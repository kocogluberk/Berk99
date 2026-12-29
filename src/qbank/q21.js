// src/qbank/q21.js — Seviye 21 (Drone) soru bankası.
// Bütün sayılar aşağıdaki sabitlerden ve küçük hesap fonksiyonlarından üretilir; verify ikinci bir yoldan denetler.
import { plot } from '../lessons/kit.js';
import { CF as CFP, MX as MXP } from '../presets-drone2.js';
import { OLC21, D21H, gsd21, adim21, aralik21, turBoyu21, enYakin21, ikiOpt21, durus21, vSon21 } from '../lessons/l21.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
/** Tam sayı; beş ve daha çok basamakta binlik boşluğu (29 400). */
const bin = (v) => {
  const s = String(Math.round(v));
  return (s.length > 4 ? s.replace(/\B(?=(\d{3})+$)/g, ' ') : s).replace('-', '−');
};
const G = 9.81;
const RHO = 1.225;
const IN = 0.0254;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const hyp = (a, b) => Math.sqrt(a * a + b * b);
/** Statik itki (N): T = Ct·ρ·n²·D⁴, n dev/s */
const thrust = (ct, rpm, D, rho = RHO) => ct * rho * (rpm / 60) ** 2 * D ** 4;
/** Durma mesafesi: tepki yolu + fren yolu */
const stopDist = (v, tr, a) => v * tr + (v * v) / (2 * a);
/** d = v·tr + v²/(2a) denkleminden en yüksek hız */
const vMax = (d, tr, a) => a * (-tr + Math.sqrt(tr * tr + (2 * d) / a));
/** 0–360 aralığında atan2 (derece) */
const bearing = (dy, dx) => (deg(Math.atan2(dy, dx)) + 360) % 360;
const pendT = (L) => 2 * Math.PI * Math.sqrt(L / G);
const impact = (h) => Math.sqrt(2 * G * h);

// ------------------------------------------------------------------ 21.1 İtki ve pervane
const IT = (() => {
  const hx = { dara: 61850, ham: 166850, k: 420 };
  hx.g = (hx.ham - hx.dara) / hx.k;
  const sc = { n1: 9000, n2: 13500, T1: 320 };
  sc.T2 = sc.T1 * (sc.n2 / sc.n1) ** 2;
  const f = { ct: 0.12, rpm: 15000, Din: 6 };
  f.D = f.Din * IN;
  f.n = f.rpm / 60;
  f.D4 = f.D ** 4;
  f.T = thrust(f.ct, f.rpm, f.D);
  f.g = (f.T / G) * 1000;
  const dia = { d1: 5, d2: 7 };
  dia.kT = (dia.d2 / dia.d1) ** 4;
  dia.kP = (dia.d2 / dia.d1) ** 5;
  const tip = { Din: 5.1, rpm: 28620, c: 343, Din2: 6, mach: 0.6 };
  tip.D = tip.Din * IN;
  tip.v = Math.PI * tip.D * (tip.rpm / 60);
  tip.M = tip.v / tip.c;
  tip.D2 = tip.Din2 * IN;
  tip.vlim = tip.mach * tip.c;
  tip.rpm2 = (tip.vlim / (Math.PI * tip.D2)) * 60;
  const ef = { g75: 1046, I75: 25.8, V75: 15.3, g25: 151, I25: 1.5, V25: 16.0 };
  ef.P75 = ef.I75 * ef.V75;
  ef.e75 = ef.g75 / ef.P75;
  ef.P25 = ef.I25 * ef.V25;
  ef.e25 = ef.g25 / ef.P25;
  const alt = { g0: 537, rho2: 1.007 };
  alt.g2 = (alt.g0 * alt.rho2) / RHO;
  const cur = { n50: 16673, n100: 28620, g50: 537, g100: 1581 };
  cur.rpmRatio = cur.n50 / cur.n100;
  cur.ideal = cur.rpmRatio ** 2;
  cur.meas = cur.g50 / cur.g100;
  const pct = { k: 1.2 };
  return { hx, sc, f, dia, tip, ef, alt, cur, pct };
})();

const L_ITKI = {
  id: 'l21-itki',
  intro: [
    { h: 'İtki nereden gelir?' },
    { p: 'Pervane kanatları küçük birer kanat profilidir: döndükçe havayı aşağı doğru hızlandırır. Newton’un üçüncü yasasına göre hava aşağı itilince pervane yukarı itilir. Drone ilerlemiyorken (motor bir standa bağlıyken ya da askıda) ölçülen itkiye **statik itki** denir. Askıda kalmak için bütün pervanelerin itkisinin toplamı drone’un ağırlığına eşit olmalıdır; fazlası tırmanma ve manevra payıdır.' },
    { formula: 'T = Ct · ρ · n² · D⁴', where: 'T: itki (N), Ct: pervaneye özgü boyutsuz itki katsayısı (tipik 0,08–0,2), ρ: hava yoğunluğu (deniz seviyesinde ≈ 1,225 kg/m³), n: devir (**dev/s** = dev/dk ÷ 60), D: pervane çapı (m; 1 inç = 0,0254 m)' },
    { p: '**Neden n² ve D⁴?** Saniyede itilen hava kütlesi, süpürülen alan (∝ D²) ile havanın hızının (∝ n·D) çarpımıyla orantılıdır; havaya verilen hız da n·D ile orantılıdır. İtki = kütle akışı × hız ∝ ρ·D²·(n·D)·(n·D) = ρ·n²·D⁴. Pervaneyi çevirmek için gereken güç ise **P = Cp·ρ·n³·D⁵** ile, yani devrin küpüyle artar.' },
    { fig: plot({ series: [{ fn: (x) => x * x, label: 'itki ∝ n²', color: '#38bdf8' }, { fn: (x) => x * x * x, label: 'güç ∝ n³', color: '#f59e0b', dash: true }], x0: 0, x1: 1.2, y0: 0, y1: 1.8, xlabel: 'devir (tam devire oran)', ylabel: 'oran' }), caption: 'Devir arttıkça itki karesiyle, güç küpüyle büyür: yüksek devirde her watt daha az itki verir.' },
    { table: { head: ['Değişiklik (aynı devirde)', 'İtki', 'Güç'], rows: [['Devir × k', '× k²', '× k³'], ['Çap 5" → 6"', '× (6/5)⁴ ≈ 2,07', '× (6/5)⁵ ≈ 2,49'], ['Hava yoğunluğu ↓ (rakım)', 'ρ ile orantılı ↓', '↓'], ['Kanat 2 → 3', 'yaklaşık %15–25 ↑', '↑']] } },
    { p: 'Pervane adı çap × adım × kanat sayısıdır: 5,1×4,3×3 pervane 5,1 inç çaplı, 4,3 inç adımlı (bir turda kaymadan ilerleyeceği mesafe) ve üç kanatlıdır. Gerçekte büyük pervane motoru daha çok yükler: motor aynı devri tutamaz, akım hızla artar.' },
    { h: 'Gaz–itki eğrisi ve verim' },
    { p: 'Gaz itkiyle doğru orantılı değildir. Devir gazla kabaca orantılıysa itki gazın karesiyle artar; tam gaza yakın ise pil gerilimi sarkar ve sargı direnci devri keser, eğri “ideal”in altına yatar. Verimin ölçüsü **g/W**’tır (gram itki / watt elektrik gücü); gaz arttıkça düşer. Uç hızı **v = π·D·n** ses hızının yaklaşık 0,6 katını geçmemelidir, yoksa verim düşer ve gürültü artar.' },
    { h: 'İtki standı' },
    { p: 'Motor bir **yük hücresine** bağlanır: üstüne gerinim ölçerler yapıştırılmış, kuvvetle çok az eğilen bir alüminyum çubuk. Çıkış milivoltun altındadır; **HX711** bu sinyali yükseltip 24 bitlik sayıya çevirir. Önce motor dururken **dara** (sıfır noktası) alınır, sonra bilinen bir ağırlıkla bulunan katsayıya bölünür.' },
    { formula: 'itki (g) = (ham − dara) / katsayı', where: 'ham: HX711 okuması, dara: motor dururken okunan ortalama, katsayı: gram başına ham değer (ör. 420)' },
    { box: 'mistake', text: 'Darayı motor dönerken almak (o anki itki “sıfır” sayılır) ve “%50 gaz = yarım itki” sanmak. Askı gazını eğriden oku, cetvelden değil.' },
    { box: 'warn', text: 'Gerçek standda ilk denemeyi pervanesiz yap, motoru sağlam vidala, pervanenin dönme düzleminde durma ve gözlük tak: kırılan kanat mermi gibi fırlar.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Bir pervane neden itki üretir? “Statik itki” ne demektir ve drone’un askıda kalması için itkinin ağırlıkla ilişkisi ne olmalıdır?',
      hint: 'Newton’un üçüncü yasasını ve havanın hangi yöne hızlandırıldığını düşün.',
      solution: [
        'Kanatlar birer kanat profilidir; döndükçe havayı aşağı doğru hızlandırır (havaya aşağı yönlü momentum verir).',
        'Newton’un üçüncü yasası: pervane havayı aşağı iterken hava da pervaneyi aynı büyüklükte yukarı iter. Bu tepki kuvveti itkidir.',
        'Statik itki, pervane ilerlemiyorken (standda ya da askıda) ölçülen itkidir; ileri uçuşta gelen hava akımı itkiyi değiştirir.',
        'Askıda kalmak için bütün motorların itkilerinin toplamı ağırlığa eşit olmalıdır: dört motorlu 600 g’lık drone’da her motor 150 g taşır. Fazlası tırmanma ve manevra payıdır.',
      ],
      answer: 'Pervane havayı aşağı hızlandırır, tepki olarak yukarı itilir; ilerlemezken ölçülen itki statik itkidir. Askıda toplam itki = ağırlık.',
    },
    {
      kind: 'hesap', diff: 1,
      q: 'İtki standında HX711 motor dururken (dara) ve motor dönerken şu değerleri okuyor. Katsayı 420 ham/g ise itki kaç gramdır?',
      given: [`dara = ${bin(IT.hx.dara)}`, `ham = ${bin(IT.hx.ham)}`, `katsayı = ${IT.hx.k} ham/g`],
      hint: 'Önce sıfır noktasını çıkar, sonra katsayıya böl.',
      solution: [
        `Daradan arındır: ${bin(IT.hx.ham)} − ${bin(IT.hx.dara)} = ${bin(IT.hx.ham - IT.hx.dara)}.`,
        `Katsayıya böl: ${bin(IT.hx.ham - IT.hx.dara)} / ${IT.hx.k} = ${fmt(IT.hx.g, 0)} g.`,
        `Dara çıkarılmasaydı ${fmt(IT.hx.ham / IT.hx.k, 0)} g okunurdu: yük hücresinin sıfır kayması itki sanılırdı.`,
      ],
      answer: `${fmt(IT.hx.g, 0)} g`,
      verify: [[IT.hx.g, 250, 0.001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Bir pervane ${bin(IT.sc.n1)} dev/dk’da ${IT.sc.T1} g itki veriyor. Aynı pervane ${bin(IT.sc.n2)} dev/dk’da yaklaşık kaç gram itki verir? Güç kaç katına çıkar?`,
      hint: 'İtki devrin karesiyle, güç küpüyle orantılıdır.',
      solution: [
        `Devir oranı: ${bin(IT.sc.n2)} / ${bin(IT.sc.n1)} = ${fmt(IT.sc.n2 / IT.sc.n1, 2)}.`,
        `İtki oranı: ${fmt(IT.sc.n2 / IT.sc.n1, 2)}² = ${fmt((IT.sc.n2 / IT.sc.n1) ** 2, 2)}.`,
        `Yeni itki: ${IT.sc.T1} × ${fmt((IT.sc.n2 / IT.sc.n1) ** 2, 2)} = ${fmt(IT.sc.T2, 0)} g.`,
        `Güç oranı: ${fmt(IT.sc.n2 / IT.sc.n1, 2)}³ ≈ ${fmt((IT.sc.n2 / IT.sc.n1) ** 3, 2)} kat.`,
      ],
      answer: `≈ ${fmt(IT.sc.T2, 0)} g; güç ≈ ${fmt((IT.sc.n2 / IT.sc.n1) ** 3, 2)} katı`,
      verify: [[IT.sc.T2, 720, 0.001], [(IT.sc.n2 / IT.sc.n1) ** 3, 3.375, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `İtki katsayısı Ct = ${fmt(IT.f.ct, 2)} olan ${IT.f.Din} inç çaplı bir pervane ${bin(IT.f.rpm)} dev/dk dönüyor. Deniz seviyesinde (ρ = 1,225 kg/m³) statik itki kaç newton ve kaç gramdır?`,
      given: [`Ct = ${fmt(IT.f.ct, 2)}`, `D = ${IT.f.Din} inç`, `devir = ${bin(IT.f.rpm)} dev/dk`, 'ρ = 1,225 kg/m³', 'g = 9,81 m/s²'],
      hint: 'Devri dev/s’ye, çapı metreye çevirmeyi unutma.',
      solution: [
        `Birimler: n = ${bin(IT.f.rpm)} / 60 = ${fmt(IT.f.n, 0)} dev/s; D = ${IT.f.Din} × 0,0254 = ${fmt(IT.f.D, 4)} m.`,
        `D⁴ = ${fmt(IT.f.D, 4)}⁴ = ${fmt(IT.f.D4 * 1e4, 3)}·10⁻⁴ m⁴; n² = ${bin(IT.f.n ** 2)}.`,
        `T = Ct·ρ·n²·D⁴ = ${fmt(IT.f.ct, 2)} × 1,225 × ${bin(IT.f.n ** 2)} × ${fmt(IT.f.D4 * 1e4, 3)}·10⁻⁴ = ${fmt(IT.f.T, 2)} N.`,
        `Grama çevir: ${fmt(IT.f.T, 2)} / 9,81 × 1000 = ${fmt(IT.f.g, 0)} g.`,
      ],
      answer: `≈ ${fmt(IT.f.T, 2)} N ≈ ${fmt(IT.f.g, 0)} g`,
      verify: [[IT.f.T, 4.956, 0.005], [IT.f.g, 505.2, 0.005]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Aynı devirde ${IT.dia.d1} inç pervane yerine ${IT.dia.d2} inç pervane (aynı profil, aynı Ct) takılırsa itki ve gereken güç kaç katına çıkar? Bu sonuç gerçekte neden tam gerçekleşmez?`,
      hint: 'T ∝ D⁴, P ∝ D⁵.',
      solution: [
        `İtki oranı: (${IT.dia.d2}/${IT.dia.d1})⁴ = ${fmt(IT.dia.d2 / IT.dia.d1, 1)}⁴ = ${fmt(IT.dia.kT, 2)}.`,
        `Güç oranı: (${IT.dia.d2}/${IT.dia.d1})⁵ = ${fmt(IT.dia.kP, 2)}.`,
        'Gerçekte büyük pervane motoru çok daha fazla yükler: motorun torku ve pilin akımı sınırlıdır, motor aynı devre çıkamaz. Devir düşünce itki de hesaplanan oranın altında kalır, akım ise hızla artar (motor ısınır).',
      ],
      answer: `İtki ≈ ${fmt(IT.dia.kT, 2)} kat, güç ≈ ${fmt(IT.dia.kP, 2)} kat (aynı devir tutulabilirse)`,
      verify: [[IT.dia.kT, 3.8416, 0.001], [IT.dia.kP, 5.37824, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Standdaki ${fmt(IT.tip.Din, 1)} inç pervane tam gazda ${bin(IT.tip.rpm)} dev/dk dönüyor. Kanat ucu hızı kaç m/s ve ses hızının (${IT.tip.c} m/s) kaçta kaçıdır? ${IT.tip.Din2} inç bir pervane için uç hızını Mach ${fmt(IT.tip.mach, 1)} ile sınırlarsan en yüksek devir kaç dev/dk olur?`,
      given: [`D = ${fmt(IT.tip.Din, 1)} inç`, `devir = ${bin(IT.tip.rpm)} dev/dk`, `ses hızı ≈ ${IT.tip.c} m/s (20 °C)`],
      hint: 'Uç bir turda π·D yol alır; saniyedeki tur sayısıyla çarp.',
      solution: [
        `D = ${fmt(IT.tip.Din, 1)} × 0,0254 = ${fmt(IT.tip.D, 4)} m; n = ${bin(IT.tip.rpm)} / 60 = ${fmt(IT.tip.rpm / 60, 0)} dev/s.`,
        `v = π·D·n = π × ${fmt(IT.tip.D, 4)} × ${fmt(IT.tip.rpm / 60, 0)} = ${fmt(IT.tip.v, 0)} m/s.`,
        `Mach sayısı: ${fmt(IT.tip.v, 0)} / ${IT.tip.c} = ${fmt(IT.tip.M, 2)}.`,
        `${IT.tip.Din2}" için sınır hız ${fmt(IT.tip.mach, 1)} × ${IT.tip.c} = ${fmt(IT.tip.vlim, 1)} m/s; n = v / (π·D) = ${fmt(IT.tip.vlim, 1)} / (π × ${fmt(IT.tip.D2, 4)}) = ${fmt(IT.tip.rpm2 / 60, 1)} dev/s = ${bin(IT.tip.rpm2)} dev/dk.`,
      ],
      answer: `≈ ${fmt(IT.tip.v, 0)} m/s (Mach ${fmt(IT.tip.M, 2)}); 6" için en çok ≈ ${bin(IT.tip.rpm2)} dev/dk`,
      verify: [[IT.tip.v, 194.1, 0.005], [IT.tip.rpm2, 25790, 0.005]],
    },
    {
      kind: 'hesap', diff: 3,
      q: 'İtki standında iki gaz noktası ölçüldü. Her nokta için elektrik gücünü ve verimi (g/W) hesapla. Verimin gazla değişimini açıkla.',
      given: [`%25 gaz: ${IT.ef.g25} g, ${fmt(IT.ef.I25, 1)} A, ${fmt(IT.ef.V25, 1)} V`, `%75 gaz: ${bin(IT.ef.g75)} g, ${fmt(IT.ef.I75, 1)} A, ${fmt(IT.ef.V75, 1)} V`],
      hint: 'P = V·I; verim = itki / güç.',
      solution: [
        `%25: P = ${fmt(IT.ef.V25, 1)} × ${fmt(IT.ef.I25, 1)} = ${fmt(IT.ef.P25, 1)} W; verim = ${IT.ef.g25} / ${fmt(IT.ef.P25, 1)} = ${fmt(IT.ef.e25, 2)} g/W.`,
        `%75: P = ${fmt(IT.ef.V75, 1)} × ${fmt(IT.ef.I75, 1)} = ${fmt(IT.ef.P75, 1)} W; verim = ${bin(IT.ef.g75)} / ${fmt(IT.ef.P75, 1)} = ${fmt(IT.ef.e75, 2)} g/W.`,
        `Verim ${fmt(IT.ef.e25 / IT.ef.e75, 2)} kat düştü. Neden: itki n² ile, mekanik güç n³ ile artar, oranları 1/n gibi azalır; ayrıca akım büyüdükçe sargı ve pil kayıpları (I²·R) artar.`,
        'Sonuç: verimli (uzun) uçuş düşük gazda, büyük ve yavaş dönen pervaneyle olur.',
      ],
      answer: `%25: ${fmt(IT.ef.e25, 2)} g/W; %75: ${fmt(IT.ef.e75, 2)} g/W`,
      verify: [[IT.ef.e25, 6.292, 0.001], [IT.ef.e75, 2.65, 0.005]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Deniz seviyesinde belli bir devirde ${IT.alt.g0} g itki veren pervane, hava yoğunluğunun yaklaşık ${fmt(IT.alt.rho2, 3)} kg/m³ olduğu 2000 m rakımlı bir yaylada aynı devirde kaç gram itki verir? Askıda kalmak için ne değişir?`,
      given: [`deniz seviyesi: ρ = 1,225 kg/m³, T = ${IT.alt.g0} g`, `2000 m: ρ ≈ ${fmt(IT.alt.rho2, 3)} kg/m³ (standart atmosfer, yaklaşık)`],
      hint: 'Formülde ρ dışındaki her şey aynı.',
      solution: [
        'T = Ct·ρ·n²·D⁴: devir, çap ve Ct aynı olduğundan itki ρ ile doğru orantılıdır.',
        `T₂ = ${IT.alt.g0} × ${fmt(IT.alt.rho2, 3)} / 1,225 = ${fmt(IT.alt.g2, 0)} g (yaklaşık %${fmt((1 - IT.alt.rho2 / RHO) * 100, 0)} az).`,
        `Aynı ağırlığı taşımak için devir √(1,225 / ${fmt(IT.alt.rho2, 3)}) = ${fmt(Math.sqrt(RHO / IT.alt.rho2), 3)} katına çıkmalıdır; güç n³ ile arttığından askı akımı artar, uçuş süresi kısalır, T/W düşer.`,
      ],
      answer: `≈ ${fmt(IT.alt.g2, 0)} g; askı için daha yüksek devir ve akım gerekir`,
      verify: [[IT.alt.g2, 441.4, 0.003]],
    },
    {
      kind: 'yorum', diff: 2,
      q: `Standda %50 gazda ${IT.cur.g50} g, %100 gazda ${bin(IT.cur.g100)} g itki ölçüldü; devirler ${bin(IT.cur.n50)} ve ${bin(IT.cur.n100)} dev/dk. “Yarım gaz yarım itki verir” düşüncesi neden yanlıştır? İtki oranını devir oranından elde ederek ölçümü yorumla.`,
      hint: 'İtki oranı = (devir oranı)². Devir gazla tam orantılı mı?',
      solution: [
        `Ölçülen itki oranı: ${IT.cur.g50} / ${bin(IT.cur.g100)} = ${fmt(IT.cur.meas, 3)} (yaklaşık %${fmt(IT.cur.meas * 100, 0)}).`,
        `Devir oranı: ${bin(IT.cur.n50)} / ${bin(IT.cur.n100)} = ${fmt(IT.cur.rpmRatio, 3)}; karesi ${fmt(IT.cur.ideal, 3)}. Formül T ∝ n² ölçümü doğruluyor.`,
        'Devir gazla tam orantılı olsaydı yarım gazda devir 0,5 kat, itki 0,25 kat olurdu. Oysa yarım gazda devir 0,58 kat: tam gazda devir “olması gereken”in altında kalıyor.',
        'Nedeni: tam gazda akım büyük olduğundan pil gerilimi sarkar (V = E − I·R_iç) ve sargı direncinde gerilim düşer; motor daha az etkin gerilim görür. Eğri tam gaza yakın yatar.',
        'Değerlendirme: (1) itki ∝ n², (2) devir gazla tam orantılı değil, (3) pil sarkması ve sargı direnci tam gazdaki devri düşürür, (4) askı gazını eğriden oku.',
      ],
      answer: `Yarım gazda itki tam itkinin ≈ %${fmt(IT.cur.meas * 100, 0)}’ü; bu (devir oranı)² ile uyumlu, “yarım itki” değil.`,
      verify: [[IT.cur.ideal, IT.cur.meas, 0.01]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'İtki standı kodunda şu üç satır var: `tarti.set_scale(420.0);`, `tarti.tare(10);`, `float itki = tarti.get_units(4);`. Her satırın görevini açıkla. `tare()` motor %30 gazda dönerken çağrılırsa ölçümler nasıl etkilenir?',
      hint: 'get_units() = (ham − dara) / katsayı.',
      solution: [
        '`set_scale(420.0)`: ham değeri grama çeviren katsayıyı ayarlar (bilinen bir ağırlıkla bulunur: ham fark / gram).',
        '`tare(10)`: 10 okumanın ortalamasını alıp sıfır noktası (dara) olarak saklar. Yük hücresinin ve bağlantının kendi ağırlığı böylece sıfırlanır.',
        '`get_units(4)`: 4 okumanın ortalamasından darayı çıkarıp katsayıya böler; sonuç gram cinsinden itkidir. Ortalama, gürültüyü azaltır.',
        'Dara motor dönerken alınırsa o anki itki “sıfır” sayılır. Sonraki bütün ölçümler o itki kadar eksik çıkar; motor durunca negatif itki görülür.',
        'Doğrusu: dara yalnızca motor dururken alınır; kalibrasyon katsayısı da bilinen bir ağırlıkla bir kez bulunur.',
      ],
      answer: 'set_scale katsayı, tare sıfır noktası, get_units gram verir; dönen motorda tare bütün ölçümleri o anki itki kadar düşük gösterir.',
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Statik itkinin T = Ct·ρ·n²·D⁴, gücün P = Cp·ρ·n³·D⁵ biçiminde olduğunu boyut analiziyle göster (T yalnızca ρ, n ve D’ye bağlı; Ct ve Cp boyutsuz). Ardından aynı pervanede devir %20 artarsa itki ve güç oranlarını bul.',
      hint: 'T = C·ρ^a·n^b·D^c yaz; kg, m, s üslerini eşitle.',
      solution: [
        'Birimler: [T] = kg·m·s⁻², [ρ] = kg·m⁻³, [n] = s⁻¹, [D] = m.',
        'T ∝ ρ^a·n^b·D^c: kg için a = 1; s için −b = −2 → b = 2; m için −3a + c = 1 → c = 4. Sonuç: T = Ct·ρ·n²·D⁴.',
        'Güç: [P] = kg·m²·s⁻³. a = 1; b = 3; −3 + c = 2 → c = 5. Sonuç: P = Cp·ρ·n³·D⁵.',
        `Devir ${fmt(IT.pct.k, 1)} kat: itki ${fmt(IT.pct.k, 1)}² = ${fmt(IT.pct.k ** 2, 2)} kat (%${fmt((IT.pct.k ** 2 - 1) * 100, 0)} artış); güç ${fmt(IT.pct.k, 1)}³ = ${fmt(IT.pct.k ** 3, 3)} kat (%${fmt((IT.pct.k ** 3 - 1) * 100, 1)} artış).`,
        'Yorum: itki/güç oranı 1/n gibi azalır; bu yüzden yüksek devir verimsizdir.',
      ],
      answer: `T ∝ ρ·n²·D⁴, P ∝ ρ·n³·D⁵; %20 devir artışı: itki × ${fmt(IT.pct.k ** 2, 2)}, güç × ${fmt(IT.pct.k ** 3, 3)}`,
      verify: [[IT.pct.k ** 2, 1.44, 0.001], [IT.pct.k ** 3, 1.728, 0.001]],
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Okul atölyesi için bir itki standı tasarla: hangi parçaları kullanırsın, ölçümü hangi sırayla yaparsın ve hangi güvenlik önlemlerini alırsın? Gaz–itki eğrisi ve g/W verimi çıkarmak için hangi büyüklükleri kaydetmelisin? Gerekçelendir.',
      hint: 'Kuvvet, akım, gerilim, devir; dara ve kalibrasyon; pervane güvenliği.',
      solution: [
        'Parçalar: sağlam gövdeye vidalı motor yuvası; motorun bağlı olduğu yük hücresi + HX711; ESC; LiPo (balans şarjlı) ya da akım sınırlı güç kaynağı; Arduino (ESC’ye 1000–2000 µs darbe, HX711 okuma); gaz için pot; ESC/pil hattında akım ve gerilim ölçümü; mümkünse optik devir sensörü.',
        'Kalibrasyon: motor dururken `tare()`; bilinen bir ağırlık (ör. 200 g) asılıp katsayı = ham fark / gram bulunur.',
        'Ölçüm sırası: önce pervanesiz çalıştırma denemesi; sonra pervane takılı, gaz %10 adımlarla artırılır, her adımda birkaç saniye beklenir ve itki (g), akım (A), gerilim (V), devir kaydedilir.',
        'Hesap: P = V·I, verim = itki / P (g/W); itki–gaz ve g/W–gaz eğrileri çizilir. Beklenen: itki yaklaşık n² ile artar, g/W gazla düşer.',
        'Güvenlik: pervanenin dönme düzleminin dışında dur, koruyucu kafes/perde, gözlük; ESC akım sınırına dikkat (tam gaz akımı ESC değerinin altında olmalı); LiPo’yu yanmaz torbada tut, hücre başına 3,3 V altına indirme.',
        'Değerlendirme ölçütleri: dara/kalibrasyon, kayıt edilen dört büyüklük, g/W hesabı, en az üç güvenlik önlemi.',
      ],
      answer: 'Yük hücresi + HX711 + ESC + akım/gerilim ölçümü; dara → kalibrasyon → adım adım gaz; P = V·I, g/W; pervane düzleminden uzak, kafes, gözlük, akım sınırı.',
    },
  ],
};

// ------------------------------------------------------------------ 21.2 Motor KV, ESC ve LiPo pil
const KV = (() => {
  const nl = { kv: 2450, s: 4, vc: 4.2 };
  nl.V = nl.s * nl.vc;
  nl.rpm = nl.kv * nl.V;
  const cr = { mah: 1500, c: 75 };
  cr.I = (cr.mah / 1000) * cr.c;
  const esc = { us: 1600, min: 1000, max: 2000, dz: 20 };
  esc.thr = (esc.us - esc.min - esc.dz) / (esc.max - esc.min - esc.dz);
  esc.naive = (esc.us - esc.min) / 10 / 100;
  const mo = { V: 15.0, kv: 2450, rpm: 33000, Rm: 0.052 };
  mo.emf = mo.rpm / mo.kv;
  mo.I = (mo.V - mo.emf) / mo.Rm;
  mo.Kt = 9.55 / mo.kv;
  mo.tau = mo.Kt * mo.I;
  const sg = { E: 16.4, R: 0.02, I: 60 };
  sg.dV = sg.I * sg.R;
  sg.V = sg.E - sg.dV;
  sg.P = sg.I * sg.I * sg.R;
  const ft = { mah: 1500, I: 18, use: 0.8 };
  ft.min = ((ft.use * ft.mah) / 1000 / ft.I) * 60;
  const eq = { kv4: 2450, s1: 4, s2: 6 };
  eq.kv6 = (eq.kv4 * eq.s1) / eq.s2;
  const bud = { Im: 32, n: 4, escs: [35, 45], mah: 1300, cs: [75, 100, 120] };
  bud.tot = bud.Im * bud.n;
  bud.Cload = bud.tot / (bud.mah / 1000);
  const ov = { gaz: 45 };
  ov.prod = ov.gaz * 1000;
  ov.wrap = ((ov.prod + 32768) % 65536) - 32768;
  ov.us = 1000 + Math.trunc(ov.wrap / 100);
  ov.ok = 1000 + ov.prod / 100;
  return { nl, cr, esc, mo, sg, ft, eq, bud, ov };
})();

const L_KV = {
  id: 'l21-kv',
  intro: [
    { h: 'KV: volt başına devir' },
    { p: '**KV**, fırçasız motorun yüksüz devrinin volt başına değeridir (dev/dk/V). 2450KV motor 16,0 V’ta yüksüz 2450 × 16 = 39 200 dev/dk döner; pervane takılınca yük altında devir düşer. Dönen motor aynı zamanda bir üreteçtir: sargılarında devirle orantılı bir **ters EMK** (n / KV) oluşur. Sargıdan geçen akımı, uygulanan gerilim ile ters EMK arasındaki fark belirler.' },
    { formula: 'n₀ = KV · V        I = (V − n / KV) / Rm        Kt = 9,55 / KV', where: 'n₀: yüksüz devir (dev/dk), V: motora uygulanan gerilim, n: yük altındaki devir, Rm: sargı direnci (Ω), Kt: tork sabiti (N·m/A), τ = Kt·I' },
    { p: 'Düşük KV motor amper başına daha çok tork verir ve büyük pervaneyi yüksek gerilimle sürer (uzun menzil, kargo). Yüksek KV motor küçük pervaneyi düşük gerilimle hızlı çevirir (yarış, tiny whoop). Aynı motoru daha çok hücreli pille sürmek devri ve gücü (∝ n³) büyütür; uç hızı ve akım sınırı aşılabilir.' },
    { h: 'ESC' },
    { p: 'ESC (elektronik hız kontrolcüsü) fırçasız motorun üç fazını MOSFET köprüleriyle sırayla anahtarlar. Girişi servo gibi **1000–2000 µs** darbedir (20 ms’de bir). Açılışta gaz en düşükteyse **silahlanır**; en yüksekteyse **kalibrasyon** kipine girer ve sonraki en düşük değeri kaydeder. Atölyedeki ESC en alttaki 20 µs’yi ölü bölge sayar: gaz = (µs − 1000 − 20) / 980.' },
    { table: { head: ['Darbe', 'Gaz'], rows: [['1000–1020 µs', '%0 (ölü bölge)'], ['1250 µs', '≈ %23'], ['1500 µs', '≈ %49'], ['2000 µs', '%100']] } },
    { h: 'LiPo pil' },
    { table: { head: ['Hücre durumu', 'Gerilim'], rows: [['Dolu', '4,2 V'], ['Nominal', '3,7 V'], ['Boş sayılır (altı zararlı)', '3,3–3,5 V'], ['Depolama', '≈ 3,8 V']] } },
    { p: '**nS** = n seri hücre (4S dolu 16,8 V). **C değeri** sürekli akım sınırını verir: akım sınırı = C × kapasite (Ah). Pilin iç direnci akım çekilince gerilimi düşürür (**sarkma**) ve ısı üretir (I²·R).' },
    { formula: 'V = E − I · R_iç        I_maks = C × Ah        t (dk) ≈ 0,8 · Ah / I_ort · 60', where: 'E: yüksüz gerilim, R_iç: iç direnç, 0,8: LiPo’nun güvenle kullanılabilen kapasite oranı' },
    { box: 'mistake', text: 'ESC’yi pilin C değerine bakarak seçmek. ESC’nin amper değeri **tek motorun** tam gaz akımından büyük olmalı; pil ise bütün motorların toplam akımını karşılamalıdır. Kalibrasyonu da pervane takılıyken yapma: tam gaz darbesi kalibrasyon yerine gaz sanılırsa motor bir anda tam devire çıkar.' },
    { box: 'warn', text: 'LiPo delinirse, kısa devre olursa ya da 4,2 V’un üstüne şarj edilirse alev alabilir: dengeli (balance) şarj, gözetimli şarj, yanmaz torba; şişmiş pili kullanma.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Motorların üzerindeki “KV” değeri neyi anlatır? Neden düşük KV motorlar büyük pervaneyle, yüksek KV motorlar küçük pervaneyle kullanılır?',
      hint: 'Kt = 9,55 / KV ve pervanenin istediği tork.',
      solution: [
        'KV, yüksüz motorun volt başına dakikadaki devridir: n₀ = KV · V.',
        'Tork sabiti Kt = 9,55 / KV’dir: KV düştükçe aynı akımla daha çok tork elde edilir.',
        'Büyük pervane yavaş dönse de çok tork ister: düşük KV motor bu torku makul akımla verir. Yüksek gerilimle (çok hücre) sürülür ki devir yeterli olsun.',
        'Küçük pervane az tork ama yüksek devir ister: yüksek KV motor düşük gerilimle bile hızlı döner. Yüksek KV motora büyük pervane takılırsa akım sınırı aşılır, motor ve ESC ısınır.',
      ],
      answer: 'KV = yüksüz devir / volt. Düşük KV: amper başına çok tork, büyük pervane; yüksek KV: yüksek devir, küçük pervane.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `${KV.nl.kv}KV motor dolu ${KV.nl.s}S LiPo ile (hücre ${fmt(KV.nl.vc, 1)} V) sürülüyor. Yüksüz devir kaç dev/dk’dır?`,
      hint: 'Önce pil gerilimini bul.',
      solution: [
        `Pil gerilimi: ${KV.nl.s} × ${fmt(KV.nl.vc, 1)} = ${fmt(KV.nl.V, 1)} V.`,
        `Yüksüz devir: n₀ = KV · V = ${KV.nl.kv} × ${fmt(KV.nl.V, 1)} = ${bin(KV.nl.rpm)} dev/dk.`,
        'Pervane takılınca yük altında devir bunun yaklaşık %70–75’ine iner.',
      ],
      answer: `${bin(KV.nl.rpm)} dev/dk`,
      verify: [[KV.nl.rpm, 41160, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `${KV.cr.mah} mAh ${KV.cr.c}C bir LiPo sürekli en çok kaç amper verebilir? Dört motorun her biri tam gazda 30 A çekiyorsa bu pil yeterli midir?`,
      hint: 'Akım sınırı = C × Ah.',
      solution: [
        `Kapasite: ${KV.cr.mah} mAh = ${fmt(KV.cr.mah / 1000, 1)} Ah.`,
        `Sınır: ${fmt(KV.cr.mah / 1000, 1)} × ${KV.cr.c} = ${fmt(KV.cr.I, 1)} A.`,
        `Dört motor tam gaz: 4 × 30 = 120 A > ${fmt(KV.cr.I, 1)} A. Sürekli tam gaz için yetersiz; kısa patlamalar kabul edilebilir ama pil ısınır ve sarkar.`,
      ],
      answer: `${fmt(KV.cr.I, 1)} A; 120 A’lik sürekli tam gaz için yetersiz`,
      verify: [[KV.cr.I, 112.5, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Kod \`esc.writeMicroseconds(${KV.esc.us})\` gönderiyor. ESC 1000–2000 µs’ye kalibreli ve en alttaki 20 µs ölü bölge. Motor yüzde kaç gaz görür? “(µs − 1000) / 10” kestirmesi ne verir?`,
      given: ['min = 1000 µs, max = 2000 µs', 'ölü bölge = 20 µs'],
      hint: 'Kullanılabilir aralık 980 µs.',
      solution: [
        'Kullanılabilir aralık: 2000 − 1000 − 20 = 980 µs.',
        `Ölü bölgeden sonraki kısım: ${KV.esc.us} − 1000 − 20 = ${KV.esc.us - 1020} µs.`,
        `Gaz = ${KV.esc.us - 1020} / 980 = ${fmt(KV.esc.thr, 3)} → %${fmt(KV.esc.thr * 100, 1)}.`,
        `Kestirme: (${KV.esc.us} − 1000) / 10 = %${fmt(KV.esc.naive * 100, 0)}; ölü bölgeyi yok saydığı için yaklaşık ${fmt((KV.esc.naive - KV.esc.thr) * 100, 1)} puan fazla söyler.`,
      ],
      answer: `≈ %${fmt(KV.esc.thr * 100, 1)} (kestirme %${fmt(KV.esc.naive * 100, 0)})`,
      verify: [[KV.esc.thr, 0.5918, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `${KV.mo.kv}KV, sargı direnci ${fmt(KV.mo.Rm, 3)} Ω olan bir motora ${fmt(KV.mo.V, 1)} V uygulanıyor; pervaneyle ${bin(KV.mo.rpm)} dev/dk dönüyor. Ters EMK, sargı akımı ve motor torku ne kadardır? (Yüksüz akımı yok say.)`,
      given: [`KV = ${KV.mo.kv} dev/dk/V`, `Rm = ${fmt(KV.mo.Rm, 3)} Ω`, `V = ${fmt(KV.mo.V, 1)} V`, `n = ${bin(KV.mo.rpm)} dev/dk`],
      hint: 'Ters EMK = n / KV; I = (V − EMK) / Rm; τ = (9,55 / KV)·I.',
      solution: [
        `Ters EMK: ${bin(KV.mo.rpm)} / ${KV.mo.kv} = ${fmt(KV.mo.emf, 2)} V.`,
        `Sargıdaki gerilim farkı: ${fmt(KV.mo.V, 1)} − ${fmt(KV.mo.emf, 2)} = ${fmt(KV.mo.V - KV.mo.emf, 2)} V.`,
        `Akım: ${fmt(KV.mo.V - KV.mo.emf, 2)} / ${fmt(KV.mo.Rm, 3)} = ${fmt(KV.mo.I, 1)} A.`,
        `Kt = 9,55 / ${KV.mo.kv} = ${fmt(KV.mo.Kt * 1000, 2)}·10⁻³ N·m/A; τ = Kt·I = ${fmt(KV.mo.tau, 3)} N·m.`,
        'Yorum: devir biraz düşerse ters EMK azalır, fark ve akım hızla büyür; motor yüklendikçe akım artar.',
      ],
      answer: `EMK ≈ ${fmt(KV.mo.emf, 2)} V, I ≈ ${fmt(KV.mo.I, 1)} A, τ ≈ ${fmt(KV.mo.tau, 3)} N·m`,
      verify: [[KV.mo.I, 29.43, 0.003], [KV.mo.Kt, 60 / (2 * Math.PI * KV.mo.kv), 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Yüksüz gerilimi ${fmt(KV.sg.E, 1)} V, iç direnci ${fmt(KV.sg.R * 1000, 0)} mΩ olan bir pilden ${KV.sg.I} A çekiliyor. Pil uçlarındaki gerilim ve pilin içinde ısıya dönüşen güç nedir?`,
      hint: 'V = E − I·R_iç; P_kayıp = I²·R_iç.',
      solution: [
        `Sarkma: I·R_iç = ${KV.sg.I} × ${fmt(KV.sg.R, 3)} = ${fmt(KV.sg.dV, 2)} V.`,
        `Uç gerilimi: ${fmt(KV.sg.E, 1)} − ${fmt(KV.sg.dV, 2)} = ${fmt(KV.sg.V, 2)} V.`,
        `Isı: I²·R_iç = ${KV.sg.I}² × ${fmt(KV.sg.R, 3)} = ${fmt(KV.sg.P, 0)} W. Bu kadar güç pilin içinde ısıya dönüşür; uzun tam gazda pil ısınır.`,
      ],
      answer: `${fmt(KV.sg.V, 2)} V; ≈ ${fmt(KV.sg.P, 0)} W ısı`,
      verify: [[KV.sg.V, 15.2, 0.001], [KV.sg.P, KV.sg.I * KV.sg.dV, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Ortalama ${KV.ft.I} A çeken bir drone ${KV.ft.mah} mAh LiPo’nun %80’ini kullanırsa kaç dakika uçar?`,
      hint: 't = 0,8 · Ah / A · 60.',
      solution: [
        `Kullanılabilir yük: 0,8 × ${fmt(KV.ft.mah / 1000, 1)} = ${fmt(KV.ft.use * KV.ft.mah / 1000, 2)} Ah.`,
        `Saat: ${fmt(KV.ft.use * KV.ft.mah / 1000, 2)} / ${KV.ft.I} = ${fmt(KV.ft.use * KV.ft.mah / 1000 / KV.ft.I, 4)} sa.`,
        `Dakika: × 60 = ${fmt(KV.ft.min, 1)} dk.`,
      ],
      answer: `≈ ${fmt(KV.ft.min, 1)} dk`,
      verify: [[KV.ft.min, 4, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `${KV.eq.s1}S pille iyi çalışan ${KV.eq.kv4}KV’lik bir kurulumu aynı pervaneyle ${KV.eq.s2}S pile taşımak istiyorsun. Yüksüz devrin aynı kalması için motorun KV’si yaklaşık kaç olmalı? Aynı 2450KV motoru 6S’e takmak neden tehlikelidir?`,
      hint: 'KV × V sabit kalmalı.',
      solution: [
        `Dolu gerilimler: ${KV.eq.s1}S = ${fmt(KV.eq.s1 * 4.2, 1)} V, ${KV.eq.s2}S = ${fmt(KV.eq.s2 * 4.2, 1)} V.`,
        `Aynı n₀ için KV₂ = KV₁ × V₁ / V₂ = ${KV.eq.kv4} × ${KV.eq.s1} / ${KV.eq.s2} = ${fmt(KV.eq.kv6, 0)} KV (piyasada buna en yakın değer, ör. 1600–1700KV, seçilir).`,
        `2450KV’yi 6S’te sürmek devri 1,5 katına çıkarır: itki 1,5² = 2,25, güç 1,5³ ≈ 3,4 kat. Akım ESC ve motor sınırını aşar, uç hızı ses hızına yaklaşır; motor dakikalar içinde yanabilir.`,
      ],
      answer: `≈ ${fmt(KV.eq.kv6, 0)} KV; 2450KV 6S’te aşırı devir ve akım demektir`,
      verify: [[KV.eq.kv6, 1633.3, 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'İtki standında pervaneli motor bir an engellenip yavaşlayınca ESC’nin gösterdiği akım hızla artıyor. Bu gözlemi ters EMK kavramıyla açıkla. Motor tamamen durdurulursa (rotor kilitli) ne olur?',
      hint: 'I = (V − n/KV) / Rm.',
      solution: [
        'Dönen motor üreteç gibi davranır; ters EMK devirle orantılıdır (n / KV).',
        'Sargı akımını gerilim farkı (V − n/KV) ve küçük sargı direnci Rm belirler.',
        'Devir düşünce ters EMK azalır, fark büyür; Rm çok küçük (onda bir ohm’un altında) olduğu için akım hızla artar ve motor daha çok tork üretir: yük ile tork bu yolla dengelenir.',
        'Rotor kilitlenirse n = 0, ters EMK sıfır olur; akım yalnızca V / Rm ile sınırlıdır (ör. 16 V / 0,052 Ω ≈ 300 A). ESC ya da sargı saniyeler içinde yanar: bu yüzden ESC’ler kilitlenme ve aşırı akım korumasıyla motoru keser.',
      ],
      answer: 'Yavaşlayan motorda ters EMK düşer, V − EMK farkı büyür, akım artar; kilitli rotorda akım yalnızca V/Rm ile sınırlıdır ve yakıcıdır.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'ESC açılışta en düşük gaz görürse ne yapar, en yüksek gaz görürse ne yapar, ortada bir değer (ör. 1500 µs) görürse ne yapar? Kalibrasyon neden pervaneler sökülüyken yapılmalıdır?',
      hint: 'Silahlanma ve kalibrasyon kipleri bir güvenlik mekanizmasıdır.',
      solution: [
        'En düşük gaz (≈1000 µs) belli bir süre görülürse ESC silahlanır (bip bip) ve gaz komutlarına uyar.',
        'En yüksek gaz (≈2000 µs) görülürse kalibrasyon kipine girer: bu değeri tam gaz olarak kaydeder, sonraki en düşük değeri de sıfır gaz olarak öğrenir.',
        'Ortada bir değer görürse ne silahlanır ne kalibrasyona girer; uyarı bipleriyle bekler. Böylece açılışta motor kazara dönmez.',
        'Kalibrasyon tam gaz darbesiyle başlar; ESC bunu yanlışlıkla gaz olarak yorumlarsa (ör. silahlı kaldıysa) motor bir anda tam devire çıkar. Pervane sökülüyse kimse yaralanmaz.',
      ],
      answer: 'Düşük: silahlanır; yüksek: kalibrasyon; orta: bekler/uyarır. Kalibrasyonda tam gaz darbesi tehlikeli olduğu için pervane sökülür.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Dört motorlu bir drone’da her motor tam gazda ${KV.bud.Im} A çekiyor. ${KV.bud.escs.join(' A ve ')} A ESC seçenekleri ile ${KV.bud.mah} mAh ${KV.bud.cs.join('C / ')}C piller arasından seçim yap ve gerekçelendir. (ESC’nin %85’in üstünde zorlanmasını “sınırda” say.)`,
      given: [`motor tam gaz akımı = ${KV.bud.Im} A`, 'motor sayısı = 4', `pil kapasitesi = ${KV.bud.mah} mAh`],
      hint: 'ESC tek motor akımına, pil toplam akıma göre seçilir.',
      solution: [
        `ESC: ${KV.bud.Im} / ${KV.bud.escs[0]} = %${fmt((KV.bud.Im / KV.bud.escs[0]) * 100, 0)} (sınırda, sıcak çalışır); ${KV.bud.Im} / ${KV.bud.escs[1]} = %${fmt((KV.bud.Im / KV.bud.escs[1]) * 100, 0)} (rahat). ${KV.bud.escs[1]} A seçilir.`,
        `Pilden toplam akım: 4 × ${KV.bud.Im} = ${KV.bud.tot} A; pilin gördüğü yük ${KV.bud.tot} / ${fmt(KV.bud.mah / 1000, 1)} = ${fmt(KV.bud.Cload, 1)}C.`,
        `Sınırlar: ${KV.bud.cs.map((c) => `${c}C → ${fmt((c * KV.bud.mah) / 1000, 1)} A`).join('; ')}.`,
        `${KV.bud.cs[0]}C yetersiz, ${KV.bud.cs[1]}C sınırda (%${fmt((KV.bud.tot / (KV.bud.cs[1] * KV.bud.mah / 1000)) * 100, 0)}), ${KV.bud.cs[2]}C rahat. Tam gaz kısa sürdüğünden 100C de kabul edilebilir ama ısınma ve sarkma artar; güvenli seçim ${KV.bud.cs[2]}C ya da daha büyük kapasite.`,
        'Değerlendirme: ESC’nin tek motora, pilin toplam akıma göre seçildiğini göstermek; yüzde zorlanmayı hesaplamak.',
      ],
      answer: `${KV.bud.escs[1]} A ESC; ${KV.bud.mah} mAh ${KV.bud.cs[2]}C pil (toplam ${KV.bud.tot} A, ≈ ${fmt(KV.bud.Cload, 0)}C yük)`,
      verify: [[KV.bud.Cload, 98.46, 0.001]],
    },
    {
      kind: 'kod', diff: 3,
      q: `Arduino Uno’da gaz yüzdesini darbeye çeviren satır şöyle: \`int us = 1000 + (gaz * 1000) / 100;\` (gaz bir \`int\`). gaz = ${KV.ov.gaz} iken Uno’da \`us\` kaç çıkar, neden? Satırı nasıl düzeltirsin?`,
      hint: 'Uno’da int 16 bittir: −32 768 … 32 767.',
      solution: [
        `Beklenen: ${KV.ov.gaz} × 1000 = ${bin(KV.ov.prod)}; / 100 = ${KV.ov.gaz * 10}; us = ${KV.ov.ok} µs.`,
        `Ama ${bin(KV.ov.prod)} > 32 767: 16 bitlik int taşar. Kalan değer ${bin(KV.ov.prod)} − 65 536 = ${bin(KV.ov.wrap)} olur.`,
        `${bin(KV.ov.wrap)} / 100 = ${fmt(Math.trunc(KV.ov.wrap / 100), 0)} (tam sayı bölmesi sıfıra doğru keser); us = 1000 + (${fmt(Math.trunc(KV.ov.wrap / 100), 0)}) = ${KV.ov.us} µs.`,
        `${KV.ov.us} µs ESC’nin en düşük değerinin altında: motor durur (havada ise drone düşer).`,
        'Düzeltme: ara sonucu long yap ya da işlemi sadeleştir: `int us = 1000 + gaz * 10;` veya `long us = 1000L + (gaz * 1000L) / 100;`.',
      ],
      answer: `us = ${KV.ov.us} µs (taşma); doğrusu ${KV.ov.ok} µs: long kullan ya da gaz × 10 yaz`,
      verify: [[KV.ov.us, 795, 0.0001]],
    },
  ],
};

// ------------------------------------------------------------------ 21.3 Drone tasarım hesabı
const TS = (() => {
  const parts = [['gövde', 120], ['4 motor (4 × 33 g)', 132], ['4 pervane (4 × 4,5 g)', 18], ['4’ü 1 arada ESC', 15], ['uçuş kartı + alıcı', 8], ['kamera + verici', 35], ['4S 1300 mAh pil', 190]];
  const sum = parts.reduce((s, p) => s + p[1], 0);
  const tow = sum * 1.05;
  const tw = { per: 1450, n: 4 };
  tw.r = (tw.n * tw.per) / tow;
  const hv = { a: 3.2, b: 8 };
  hv.ga = 1 / Math.sqrt(hv.a);
  hv.gb = 1 / Math.sqrt(hv.b);
  const ft = { mah: 2200, I: 14, use: 0.8, pay: 0.9 };
  ft.min = ((ft.use * ft.mah) / 1000 / ft.I) * 60 * ft.pay;
  const bd = { Im: 28, esc: 30, mah: 1500, c: 100, n: 4 };
  bd.escPct = bd.Im / bd.esc;
  bd.lim = (bd.mah / 1000) * bd.c;
  bd.tot = bd.Im * bd.n;
  bd.C = bd.tot / (bd.mah / 1000);
  const sp = { m0: 400, mA: 200, capA: 1300, IA: 12, mB: 400, capB: 2600 };
  sp.WA = sp.m0 + sp.mA;
  sp.WB = sp.m0 + sp.mB;
  sp.IB = sp.IA * (sp.WB / sp.WA) ** 1.5;
  sp.tA = ((0.8 * sp.capA) / 1000 / sp.IA) * 60;
  sp.tB = ((0.8 * sp.capB) / 1000 / sp.IB) * 60;
  const li = { s: 6, mah: 4000, c: 10, Im: 12, n: 4 };
  li.lim = (li.mah / 1000) * li.c;
  li.tot = li.Im * li.n;
  const lr = { W: 900, per: 1000, n: 4, ah: 4.0, use: 0.85, Ih: 4.6, Ia: 10, pay: 0.9 };
  lr.tw = (lr.n * lr.per) / lr.W;
  lr.th = ((lr.ah * lr.use) / lr.Ih) * 60 * lr.pay;
  lr.ta = ((lr.ah * lr.use) / lr.Ia) * 60 * lr.pay;
  return { parts, sum, tow, tw, hv, ft, bd, sp, li, lr };
})();

const L_TASARIM = {
  id: 'l21-tasarim',
  intro: [
    { h: 'İtki/ağırlık oranı' },
    { p: 'Bir drone tasarımının ilk sayısı **T/W**’dir: bütün motorların tam gaz itkisinin toplamı bölü kalkış ağırlığı. T/W = 1 drone’u ancak tam gazda havada tutar; sakin uçuş için en az 2, kameralı/uzun menzil için 4–6, freestyle ve yarış için 8–12 tipiktir. **Kalkış ağırlığı** gövde, motorlar, pervaneler, ESC, uçuş kartı, pil, kamera ve yükün toplamıdır; kablo, vida, bant için yaklaşık %5 eklenir.' },
    { formula: 'T/W = (motor sayısı × motor başına tam gaz itkisi) / kalkış ağırlığı', where: 'itki ve ağırlık aynı birimde (gram ya da newton). Tam gaz itkisi, bütün motorlar birlikte çalışırken (pil sarkmış hâlde) ölçülmelidir.' },
    { table: { head: ['Tür', 'T/W', 'Askı gazı', 'Uçuş'], rows: [['Kameralı / F450', '3–5', '%35–45', '12–20 dk'], ['5" freestyle', '8–12', '%20–30', '3–6 dk agresif'], ['7" uzun menzil', '4–6', '%25–35', '15–30 dk'], ['Kargo heksa', '2,5–3,5', '%45–55', '10–18 dk']] } },
    { h: 'Askı gazı, akım bütçesi, uçuş süresi' },
    { p: 'Askıda her motor ağırlığın 1/n’ini taşır. İtki gazın kabaca karesiyle arttığından kaba bir üst sınır **askı gazı ≈ 1/√(T/W)**’dir; pil sarkmasını da çözen atölye hesabı biraz daha düşük bulur. Askı gazı %50’yi geçerse rüzgâra ve manevraya pay kalmaz.' },
    { list: ['**ESC**: amper değeri tek motorun tam gaz akımından büyük olmalı (%85’in üstü sınırda).', '**Pil**: C × Ah, bütün motorların toplam akımını karşılamalı.', '**Uçuş süresi** ≈ kullanılabilir Ah / ortalama akım × 60 dk (LiPo’da %80, Li-ion’da ≈ %85 kullanılabilir); rüzgâr ve manevra için ayrıca pay bırakılır.'] },
    { h: 'Ağırlık sarmalı' },
    { p: 'Pil büyüdükçe enerji artar ama ağırlık da artar. Askı gücü ağırlığın yaklaşık **1,5’inci kuvvetiyle** büyüdüğünden (P ∝ W^1,5) pilin getirisi azalır; basit modelde süre, pil kütlesi drone’un geri kalanının iki katına ulaşınca en büyük olur ve sonra kısalır. Gerçekte çok önce askı gazı %50’yi aşar. Uzun menzil için önce verimi artır: düşük KV, büyük pervane, hafif gövde, enerji yoğunluğu yüksek **Li-ion** (ama C değeri düşük).' },
    { box: 'mistake', text: 'T/W’yi katalogdaki “tek motor, taze pil” itkisinden hesaplamak; dört motor birlikte çekince pil sarkar ve toplam itki dört katın altında kalır. Uçuşu uzatmak için durmadan pil büyütmek de yaygın bir hatadır.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'T/W oranı 1, 2, 5 ve 10 olan dört drone’u karşılaştır: her biri ne için uygundur? T/W’yi büyütmenin bedeli nedir?',
      hint: 'Manevra payı ile ağırlık/uçuş süresi arasındaki dengeyi düşün.',
      solution: [
        'T/W = 1: yalnızca tam gazda asılı kalır; hiç manevra ve rüzgâr payı yoktur, uçulamaz.',
        'T/W = 2: sakin uçuş ve ağır yük için alt sınır (kargo).',
        'T/W = 5: kameralı ve uzun menzilli uçuş; rahat manevra payı, makul uçuş süresi.',
        'T/W = 10: freestyle/yarış; çok hızlı tırmanma ve sert manevralar.',
        'Bedel: daha güçlü motor ve daha yüksek akımlı pil gerekir; ağırlık ve akım artar, uçuş süresi kısalır.',
      ],
      answer: '1: uçamaz; 2: kargo/sakin; 5: kamera/uzun menzil; 10: freestyle/yarış. Bedel: ağırlık, akım, kısa uçuş.',
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Bir 5 inç drone’un parça ağırlıkları aşağıda. Kablo, vida ve bant için %5 ekleyerek kalkış ağırlığını bul.',
      given: TS.parts.map(([n, g]) => `${n}: ${fmt(g, g % 1 ? 1 : 0)} g`),
      hint: 'Topla, sonra 1,05 ile çarp.',
      solution: [
        `Toplam: ${TS.parts.map((p) => fmt(p[1], 0)).join(' + ')} = ${fmt(TS.sum, 0)} g.`,
        `%5 ek: ${fmt(TS.sum, 0)} × 1,05 = ${fmt(TS.tow, 1)} g.`,
        'Bu ek gerçekte de unutulur; drone hep hesaptan ağır çıkar.',
      ],
      answer: `≈ ${fmt(TS.tow, 1)} g`,
      verify: [[TS.tow, 543.9, 0.001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Önceki sorudaki drone’un (kalkış ağırlığı ${fmt(TS.tow, 1)} g) dört motoru birlikte tam gazdayken her biri ${bin(TS.tw.per)} g itki veriyor. T/W kaçtır, bu drone ne için uygundur?`,
      hint: 'Toplam itki / ağırlık.',
      solution: [
        `Toplam itki: ${TS.tw.n} × ${bin(TS.tw.per)} = ${bin(TS.tw.n * TS.tw.per)} g.`,
        `T/W = ${bin(TS.tw.n * TS.tw.per)} / ${fmt(TS.tow, 1)} = ${fmt(TS.tw.r, 1)}.`,
        'Freestyle/yarış aralığında (8–12).',
      ],
      answer: `T/W ≈ ${fmt(TS.tw.r, 1)} (freestyle)`,
      verify: [[TS.tw.r, 10.66, 0.002]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `İtki gazın karesiyle artıyor varsayımıyla T/W = ${fmt(TS.hv.a, 1)} olan kargo drone’u ile T/W = ${TS.hv.b} olan freestyle drone’un askı gazlarını kabaca tahmin et. Atölyenin (pil sarkmasını çözen) hesabı neden biraz daha düşük bulur?`,
      hint: 'gaz² ∝ itki → askıda gaz² = 1/(T/W).',
      solution: [
        'Askıda gereken itki tam itkinin 1/(T/W) katıdır. İtki ∝ gaz² ise gaz = √(1/(T/W)) = 1/√(T/W).',
        `Kargo: 1/√${fmt(TS.hv.a, 1)} = ${fmt(TS.hv.ga, 3)} → ≈ %${fmt(TS.hv.ga * 100, 0)}.`,
        `Freestyle: 1/√${TS.hv.b} = ${fmt(TS.hv.gb, 3)} → ≈ %${fmt(TS.hv.gb * 100, 0)}.`,
        'Tam gaz itkisi pil sarkmış hâlde ölçülür; askıda akım küçük olduğundan pil daha az sarkar, motor aynı gazda “tam gaza oranla” daha çok devir yapar. Bu yüzden gerçek askı gazı bu kaba üst sınırın biraz altındadır.',
      ],
      answer: `Kargo ≈ %${fmt(TS.hv.ga * 100, 0)}, freestyle ≈ %${fmt(TS.hv.gb * 100, 0)} (üst sınır)`,
      verify: [[TS.hv.ga, 0.559, 0.002], [TS.hv.gb, 0.3536, 0.002]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Kameralı bir drone askıda pilden ortalama ${TS.ft.I} A çekiyor. Pil 4S ${bin(TS.ft.mah)} mAh LiPo (kullanılabilir %80). Rüzgâr ve manevra için %10 pay bırakırsan askı süresi kaç dakikadır?`,
      hint: 'Kullanılabilir Ah / A × 60 × 0,9.',
      solution: [
        `Kullanılabilir: 0,8 × ${fmt(TS.ft.mah / 1000, 1)} = ${fmt(TS.ft.use * TS.ft.mah / 1000, 2)} Ah.`,
        `Süre: ${fmt(TS.ft.use * TS.ft.mah / 1000, 2)} / ${TS.ft.I} × 60 = ${fmt(TS.ft.min / TS.ft.pay, 2)} dk.`,
        `%10 pay: × 0,9 = ${fmt(TS.ft.min, 1)} dk.`,
      ],
      answer: `≈ ${fmt(TS.ft.min, 1)} dk`,
      verify: [[TS.ft.min, 6.789, 0.002]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Her motor tam gazda ${TS.bd.Im} A çekiyor; ESC’ler ${TS.bd.esc} A, pil ${bin(TS.bd.mah)} mAh ${TS.bd.c}C. ESC ve pil hangi oranda zorlanır? Atölyenin uyarı kurallarına göre değerlendir (%85 üstü sarı, %100 üstü kırmızı).`,
      hint: 'ESC tek motora, pil dört motorun toplamına bakar.',
      solution: [
        `ESC: ${TS.bd.Im} / ${TS.bd.esc} = %${fmt(TS.bd.escPct * 100, 1)} → sarı uyarı (sınırda).`,
        `Pil sınırı: ${fmt(TS.bd.mah / 1000, 1)} × ${TS.bd.c} = ${fmt(TS.bd.lim, 0)} A; toplam akım ${TS.bd.n} × ${TS.bd.Im} = ${TS.bd.tot} A.`,
        `Pilin gördüğü yük: ${TS.bd.tot} / ${fmt(TS.bd.mah / 1000, 1)} = ${fmt(TS.bd.C, 1)}C (sınırın %${fmt((TS.bd.tot / TS.bd.lim) * 100, 0)}’ü) → uygun.`,
        'Öneri: bir üst ESC (ör. 35–45 A) seçmek; pil yeterli.',
      ],
      answer: `ESC %${fmt(TS.bd.escPct * 100, 0)} (sınırda), pil ${fmt(TS.bd.C, 1)}C / ${TS.bd.c}C (uygun)`,
      verify: [[TS.bd.escPct, 0.9333, 0.001], [TS.bd.C, 74.67, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Pilsiz ${TS.sp.m0} g’lık bir gövdeye ${TS.sp.mA} g’lık ${bin(TS.sp.capA)} mAh pil takınca askı akımı ${TS.sp.IA} A. Aynı hücre tipinden ${TS.sp.mB} g’lık ${bin(TS.sp.capB)} mAh pil takılırsa askı akımı ve süresi ne olur? (Askı akımı ağırlığın 1,5’inci kuvvetiyle artar; LiPo’nun %80’i kullanılır.)`,
      hint: 'I₂ = I₁·(W₂/W₁)^1,5.',
      solution: [
        `Ağırlıklar: W₁ = ${TS.sp.WA} g, W₂ = ${TS.sp.WB} g; oran ${fmt(TS.sp.WB / TS.sp.WA, 3)}.`,
        `I₂ = ${TS.sp.IA} × ${fmt(TS.sp.WB / TS.sp.WA, 3)}^1,5 = ${TS.sp.IA} × ${fmt((TS.sp.WB / TS.sp.WA) ** 1.5, 3)} = ${fmt(TS.sp.IB, 2)} A.`,
        `Süre 1: 0,8 × ${fmt(TS.sp.capA / 1000, 1)} / ${TS.sp.IA} × 60 = ${fmt(TS.sp.tA, 2)} dk.`,
        `Süre 2: 0,8 × ${fmt(TS.sp.capB / 1000, 1)} / ${fmt(TS.sp.IB, 2)} × 60 = ${fmt(TS.sp.tB, 2)} dk.`,
        `Kapasite 2 katına çıktı ama süre yalnızca ${fmt(TS.sp.tB / TS.sp.tA, 2)} katına çıktı: ağırlık sarmalı.`,
      ],
      answer: `I ≈ ${fmt(TS.sp.IB, 1)} A; süre ${fmt(TS.sp.tA, 1)} dk → ${fmt(TS.sp.tB, 1)} dk (× ${fmt(TS.sp.tB / TS.sp.tA, 2)})`,
      verify: [[TS.sp.IB, 18.475, 0.002], [TS.sp.tB, 6.755, 0.002]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Basit modelde askı akımı toplam ağırlığın 1,5’inci kuvvetiyle artıyor ve pil kapasitesi pil kütlesiyle orantılı. Uçuş süresini pil kütlesi m_p’nin fonksiyonu olarak yaz ve sürenin m_p = 2·m₀ olduğunda (m₀: pilsiz kütle) en büyük olduğunu göster.',
      hint: 't ∝ kapasite / akım; türevi sıfıra eşitle.',
      solution: [
        'Kapasite Q = k·m_p; askı akımı I = c·(m₀ + m_p)^1,5. Süre t = Q / I ∝ m_p / (m₀ + m_p)^1,5.',
        'f(m) = m·(m₀ + m)^(−1,5). Türev: f′ = (m₀ + m)^(−1,5) − 1,5·m·(m₀ + m)^(−2,5).',
        '(m₀ + m)^(−2,5) parantezine al: f′ = (m₀ + m)^(−2,5)·[(m₀ + m) − 1,5·m] = (m₀ + m)^(−2,5)·(m₀ − 0,5·m).',
        'f′ = 0 → m₀ − 0,5·m = 0 → m = 2·m₀. Küçük m’de f′ > 0, büyük m’de f′ < 0: bu bir en büyük değerdir.',
        'Örnek: 400 g gövde için en uzun süre 800 g pilde. Gerçekte çok önce askı gazı %50’yi aşar; uygulamada pil kütlesi bunun çok altında seçilir.',
      ],
      answer: 't ∝ m_p/(m₀+m_p)^1,5; dt/dm_p = 0 → m_p = 2·m₀',
      verify: [[(() => { let best = 0; let bm = 0; for (let m = 1; m <= 3000; m++) { const t = m / (400 + m) ** 1.5; if (t > best) { best = t; bm = m; } } return bm; })(), 800, 0.002]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Uzun menzil drone’unda ${TS.li.s}S ${bin(TS.li.mah)} mAh Li-ion pil var; sürekli akım sınırı ${TS.li.c}C. Agresif uçuşta dört motorun her biri ${TS.li.Im} A çekiyor. Pil bu akımı verebilir mi? Ne olur?`,
      hint: 'C × Ah ile toplam akımı karşılaştır.',
      solution: [
        `Sınır: ${fmt(TS.li.mah / 1000, 1)} × ${TS.li.c} = ${fmt(TS.li.lim, 0)} A.`,
        `Toplam akım: ${TS.li.n} × ${TS.li.Im} = ${TS.li.tot} A → pil ${fmt(TS.li.tot / (TS.li.mah / 1000), 0)}C ile zorlanır (%${fmt((TS.li.tot / TS.li.lim) * 100, 0)}).`,
        'Li-ion’un iç direnci yüksektir: bu akımda gerilim çok sarkar, motorlar daha az itki verir ve pil ısınır. Li-ion sakin, uzun uçuş içindir; tam gaz patlamaları kısa tutulmalıdır.',
      ],
      answer: `Hayır: sınır ${fmt(TS.li.lim, 0)} A, istenen ${TS.li.tot} A (≈ ${fmt(TS.li.tot / (TS.li.mah / 1000), 0)}C)`,
      verify: [[TS.li.tot / TS.li.lim, 1.2, 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Hazır bir drone’a 150 g’lık bir kamera ekledin. Tasarım kartlarında hangi değerler, hangi yönde değişir? Zincirleme etkiyi sırayla açıkla.',
      hint: 'Ağırlık → askı itkisi → gaz → akım → süre.',
      solution: [
        'Kalkış ağırlığı 150 g artar (ayrıca bağlantı parçaları).',
        'T/W düşer: aynı toplam itki daha büyük ağırlığa bölünür.',
        'Askıda her motorun taşıması gereken itki artar → askı gazı yükselir, manevra payı azalır.',
        'İtki ∝ n², güç ∝ n³ olduğundan askı akımı itkiden daha hızlı artar (yaklaşık W^1,5).',
        'Uçuş süresi kısalır; ağırlık merkezi kayarsa motorlar eşit olmayan yük taşır ve biri daha çabuk ısınır.',
      ],
      answer: 'T/W ↓, askı gazı ↑, askı akımı ↑ (≈ W^1,5), uçuş süresi ↓; ağırlık merkezi kayabilir.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Bir öğrenci T/W’yi katalogdaki “tek motor, taze pil, standda” itkisini dörtle çarparak hesaplıyor. Bu yöntem neden iyimser sonuç verir?',
      hint: 'Dört motor birlikte çekince pil ne yapar?',
      solution: [
        'Katalog değeri tek motor içindir: pil yalnızca o motorun akımını verir, gerilim az sarkar.',
        'Dört motor birlikte tam gaz çekince toplam akım dört katına çıkar; V = E − I·R_iç sarkması dört kat büyür. Her motor daha düşük gerilim görür, devri ve itkisi düşer.',
        'Ayrıca pil kısmen boşalmışken gerilim daha düşüktür; kablolar ve konnektörler de ek direnç ekler.',
        'Gövde ve pervanelerin birbirinin hava akımını bozması da itkiyi azaltır. Sonuç: gerçek T/W katalogdan hesaplanandan belirgin biçimde düşüktür.',
      ],
      answer: 'Ortak pil sarkması, boşalmış pil, kablo direnci ve hava akımı etkileşimi yüzünden gerçek toplam itki 4 × katalog değerinin altındadır.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `T/W ≥ 4 ve askıda en az 30 dk uçan bir 7 inç uzun menzil drone’u tasarla. Parça seçimini gerekçelendir ve örnek değerlerle doğrula: kalkış ağırlığı ${TS.lr.W} g.`,
      given: [`kalkış ağırlığı = ${TS.lr.W} g`, `motor başına tam gaz itkisi (birlikte) = ${bin(TS.lr.per)} g`, `pil: 6S ${fmt(TS.lr.ah, 1)} Ah Li-ion, kullanılabilir %${fmt(TS.lr.use * 100, 0)}`, `askı akımı = ${fmt(TS.lr.Ih, 1)} A, agresif ortalama = ${TS.lr.Ia} A`, 'pay = %10'],
      hint: 'Düşük KV + büyük pervane + Li-ion; T/W ve süreyi hesapla.',
      solution: [
        'Seçim: 7" pervane ve ~1300KV (6S) motor: büyük pervane yavaş döner, g/W verimi yüksektir. 6S Li-ion: gram başına daha çok enerji, derin boşaltılabilir; C değeri düşük olduğu için tam gaz kısa tutulur. Hafif karbon gövde.',
        `T/W = ${TS.lr.n} × ${bin(TS.lr.per)} / ${TS.lr.W} = ${fmt(TS.lr.tw, 2)} ≥ 4 ✓.`,
        `Askı süresi: ${fmt(TS.lr.ah, 1)} × ${fmt(TS.lr.use, 2)} / ${fmt(TS.lr.Ih, 1)} × 60 × 0,9 = ${fmt(TS.lr.th, 1)} dk ≥ 30 ✓.`,
        `Agresif uçuş: ${fmt(TS.lr.ah, 1)} × ${fmt(TS.lr.use, 2)} / ${TS.lr.Ia} × 60 × 0,9 = ${fmt(TS.lr.ta, 1)} dk.`,
        'Kontroller: ESC tek motor tam gaz akımından büyük; pilin C × Ah değeri agresif toplam akımı karşılamalı (ör. 4 Ah × 10C = 40 A); askı gazı %25–35 aralığında; pervane gövdeye sığmalı.',
        'Değerlendirme: seçimlerin verimle gerekçelendirilmesi, iki hesap (T/W, süre), akım bütçesi kontrolü.',
      ],
      answer: `T/W ≈ ${fmt(TS.lr.tw, 2)}, askı ≈ ${fmt(TS.lr.th, 1)} dk, agresif ≈ ${fmt(TS.lr.ta, 1)} dk: hedefler sağlanır.`,
      verify: [[TS.lr.th, 39.91, 0.002], [TS.lr.tw, 4.444, 0.002]],
    },
  ],
};

// ------------------------------------------------------------------ 21.4 Uçuş kartı ve PID ayarı
const PD = (() => {
  const os = { sp: 250, pk: 285 };
  os.p = (os.pk - os.sp) / os.sp;
  os.lo = os.sp * 0.95;
  os.hi = os.sp * 1.05;
  const st = { sp: 300, y: 240, y0: 225, dt: 0.002, kp: 0.002, ki: 0.01, kd: 1e-5, I0: 0.02 };
  st.e = st.sp - st.y;
  st.P = st.kp * st.e;
  st.I = st.I0 + st.ki * st.e * st.dt;
  st.rate = (st.y - st.y0) / st.dt;
  st.D = -st.kd * st.rate;
  st.u = st.P + st.I + st.D;
  // Mikser: M1 ön sağ, M2 arka sağ, M3 arka sol, M4 ön sol. Sağa yatış: sol +, sağ −. İleri: arka +, ön −. Sağa yaw: M1, M3 +.
  const mix = (thr, roll, pitch, yaw) => [thr - roll - pitch + yaw, thr - roll + pitch - yaw, thr + roll + pitch + yaw, thr + roll - pitch - yaw];
  const m1 = { thr: 0.5, roll: 0.05, pitch: 0.04, yaw: 0 };
  m1.m = mix(m1.thr, m1.roll, m1.pitch, m1.yaw);
  const m2 = { thr: 0.4, roll: 0.02, pitch: 0, yaw: 0.03 };
  m2.m = mix(m2.thr, m2.roll, m2.pitch, m2.yaw);
  const kk = { jump: 200, dt: 0.002, kd: 1e-5, kp: 0.002 };
  kk.Derr = kk.kd * (kk.jump / kk.dt);
  kk.P = kk.kp * kk.jump;
  const wu = { e: 20, t: 0.5, dt: 0.002, ki: 0.01 };
  wu.loop = (() => { let I = 0; for (let k = 0; k < Math.round(wu.t / wu.dt); k++) I += wu.ki * wu.e * wu.dt; return I; })();
  return { os, st, m1, m2, kk, wu };
})();
const mm = (arr) => arr.map((v, i) => `M${i + 1} = ${fmt(v, 2)}`).join(', ');

const L_PID = {
  id: 'l21-pid',
  intro: [
    { h: 'İç içe iki döngü' },
    { p: 'Uçuş kartı saniyede binlerce kez jiroskobu okur. **Dış döngü** (açı modunda) açı hatasını istenen **dönüş hızına** çevirir; **iç döngü** (oran PID) bu hıza ulaşmak için motorlara fark komutu verir. Jiroskop hızı doğrudan ve gecikmesiz ölçer, açı ise tahmin edilir ve yavaştır: hızlı büyüklük içte, yavaş büyüklük dışta denetlenir. **Mikser** roll/pitch/yaw komutlarını dört motora gaz farkı olarak dağıtır.' },
    { table: { head: ['İstek', 'Hızlanan', 'Yavaşlayan'], rows: [['Sağa yat (roll)', 'sol: M3, M4', 'sağ: M1, M2'], ['Burnu indir, ileri (pitch)', 'arka: M2, M3', 'ön: M1, M4'], ['Sağa dön (yaw)', 'saat tersi dönen: M1, M3', 'saat yönü dönen: M2, M4'], ['Yüksel', 'hepsi', '—']] } },
    { p: 'M1 ön sağ, M2 arka sağ, M3 arka sol, M4 ön sol. Komşu pervaneler zıt yönde döner; tepki torkları birbirini götürür. Yaw için bir yöne dönen çifti hızlandırıp ötekini yavaşlatırsın: toplam itki değişmez, gövde tepki torkuyla döner.' },
    { h: 'PID terimleri' },
    { formula: 'hata = hedef − ölçüm;  komut = Kp·hata + I + D + FF;  I ← I + Ki·hata·dt;  D = −Kd·(ölçüm − önceki ölçüm)/dt', where: 'dt: döngü aralığı (ör. 0,002 s), FF: çubuk hareketine doğrudan tepki (ileri besleme)' },
    { table: { head: ['Terim', 'Etkisi', 'Fazlası'], rows: [['P', 'hataya orantılı tepki: hız', 'aşım, hızlı titreşim'], ['I', 'kalıcı hatayı ve rüzgârı siler', 'yavaş salınım, windup'], ['D', 'değişime karşı fren: sönüm', 'gürültü, motor ısınması'], ['FF', 'çubuğa hatayı beklemeden tepki', 'aşım']] } },
    { p: '**D ölçümden** alınır: çubuk aniden oynayınca hedef sıçrar ve hatanın türevi dev bir “tekme” üretirdi; ölçüm sıçramaz. **I terimi** motorlar doyduğunda dondurulur, yoksa birikmeye devam eder (windup) ve drone hedefi geçtikten sonra da aynı yöne iter.' },
    { h: 'Adım cevabını okumak' },
    { list: ['**Yükselme süresi**: cevabın %10’dan %90’a çıkma süresi.', '**Aşım**: (tepe − hedef) / hedef, yüzde olarak.', '**Oturma süresi**: ±%5 bandına girip kaldığı an.', '**Salınım sayısı**. İyi ayar: hızlı yükselme, %10’dan az aşım, salınım yok.'] },
    { box: 'mistake', text: 'Aşımı görünce yalnızca P’yi kısmak (drone hantallaşır) ve aynı anda birkaç değeri değiştirmek. Önce D ile sönüm ekle; her denemede tek değeri değiştir, önce iç döngüyü ayarla.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Uçuş kartı neden tek bir açı döngüsü yerine iç içe iki döngü (dış: açı, iç: dönüş hızı) kullanır? Her döngünün girişi ve çıkışı nedir?',
      hint: 'Hangi büyüklük doğrudan ve hızlı ölçülür?',
      solution: [
        'İç döngü (oran PID): girişi hedef dönüş hızı ile jiroskobun ölçtüğü hız arasındaki fark; çıkışı motorlara gaz farkı (mikser üzerinden).',
        'Dış döngü (açı): girişi istenen açı ile tahmin edilen açı arasındaki fark; çıkışı iç döngünün hedef dönüş hızı.',
        'Jiroskop hızı doğrudan, çok az gecikmeyle ölçer; açı ise jiroskop ve ivmeölçerden hesapla tahmin edilir ve daha yavaştır.',
        'Hızlı büyüklüğü içte, yavaş büyüklüğü dışta denetlemek kararlı ve çevik bir sistem verir; ayrıca akro modunda yalnızca iç döngü kullanılabilir.',
      ],
      answer: 'Dış döngü açı hatası → hedef hız; iç döngü hız hatası → motor komutu. Hızlı ölçülen hız içte, yavaş tahmin edilen açı dışta denetlenir.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Oran darbesinde hedef ${PD.os.sp} °/s, cevabın tepesi ${PD.os.pk} °/s. Aşım yüzde kaçtır? ±%5 oturma bandı hangi aralıktır? Ayar iyi mi?`,
      hint: 'Aşım = (tepe − hedef) / hedef.',
      solution: [
        `Aşım = (${PD.os.pk} − ${PD.os.sp}) / ${PD.os.sp} = ${fmt(PD.os.p, 3)} → %${fmt(PD.os.p * 100, 1)}.`,
        `Bant: ${PD.os.sp} ± ${fmt(PD.os.sp * 0.05, 1)} → ${fmt(PD.os.lo, 1)} … ${fmt(PD.os.hi, 1)} °/s.`,
        '%10’un (atölye görevinde %12’nin) üstünde: D artırılmalı ya da P/FF biraz azaltılmalı.',
      ],
      answer: `%${fmt(PD.os.p * 100, 0)}; bant ${fmt(PD.os.lo, 1)}–${fmt(PD.os.hi, 1)} °/s; fazla aşım`,
      verify: [[PD.os.p, 0.14, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Oran döngüsünün bir turunda değerler aşağıda. P, I, D terimlerini ve komutu hesapla (FF = 0). D’nin işareti neyi anlatır?',
      given: [`hedef = ${PD.st.sp} °/s, ölçüm = ${PD.st.y} °/s, önceki ölçüm = ${PD.st.y0} °/s`, `dt = ${fmt(PD.st.dt, 3)} s`, `Kp = ${fmt(PD.st.kp, 3)}, Ki = ${fmt(PD.st.ki, 2)}, Kd = 1·10⁻⁵`, `I’nın eski değeri = ${fmt(PD.st.I0, 3)}`],
      hint: 'D = −Kd·(ölçüm − önceki)/dt.',
      solution: [
        `Hata = ${PD.st.sp} − ${PD.st.y} = ${PD.st.e} °/s; P = ${fmt(PD.st.kp, 3)} × ${PD.st.e} = ${fmt(PD.st.P, 3)}.`,
        `I = ${fmt(PD.st.I0, 3)} + ${fmt(PD.st.ki, 2)} × ${PD.st.e} × ${fmt(PD.st.dt, 3)} = ${fmt(PD.st.I, 4)}.`,
        `Ölçümün değişim hızı = (${PD.st.y} − ${PD.st.y0}) / ${fmt(PD.st.dt, 3)} = ${bin(PD.st.rate)} °/s²; D = −1·10⁻⁵ × ${bin(PD.st.rate)} = ${fmt(PD.st.D, 3)}.`,
        `Komut = ${fmt(PD.st.P, 3)} + ${fmt(PD.st.I, 4)} + (${fmt(PD.st.D, 3)}) = ${fmt(PD.st.u, 4)}.`,
        'D negatif: ölçüm hedefe hızla yaklaştığı için fren yapar; P’nin isteğinin bir kısmını geri alarak aşımı önler (sönüm).',
      ],
      answer: `P = ${fmt(PD.st.P, 3)}, I = ${fmt(PD.st.I, 4)}, D = ${fmt(PD.st.D, 3)}; komut ≈ ${fmt(PD.st.u, 4)}`,
      verify: [[PD.st.u, 0.0662, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Toplam gaz ${fmt(PD.m1.thr, 2)}. PID sağa yatış için ${fmt(PD.m1.roll, 2)}, ileri yunuslama (burun aşağı) için ${fmt(PD.m1.pitch, 2)} istiyor, yaw 0. M1 ön sağ, M2 arka sağ, M3 arka sol, M4 ön sol. Dört motorun komutu nedir?`,
      hint: 'Sağa yatış: sol motorlar +, sağ −. İleri: arka +, ön −.',
      solution: [
        `M1 (ön sağ) = ${fmt(PD.m1.thr, 2)} − ${fmt(PD.m1.roll, 2)} − ${fmt(PD.m1.pitch, 2)} = ${fmt(PD.m1.m[0], 2)}.`,
        `M2 (arka sağ) = ${fmt(PD.m1.thr, 2)} − ${fmt(PD.m1.roll, 2)} + ${fmt(PD.m1.pitch, 2)} = ${fmt(PD.m1.m[1], 2)}.`,
        `M3 (arka sol) = ${fmt(PD.m1.thr, 2)} + ${fmt(PD.m1.roll, 2)} + ${fmt(PD.m1.pitch, 2)} = ${fmt(PD.m1.m[2], 2)}.`,
        `M4 (ön sol) = ${fmt(PD.m1.thr, 2)} + ${fmt(PD.m1.roll, 2)} − ${fmt(PD.m1.pitch, 2)} = ${fmt(PD.m1.m[3], 2)}.`,
        `Ortalama ${fmt(PD.m1.m.reduce((a, b) => a + b) / 4, 2)}: toplam itki aynı, yalnızca dağılım değişti.`,
      ],
      answer: mm(PD.m1.m),
      verify: [[PD.m1.m[2], 0.59, 0.001], [PD.m1.m[0], 0.41, 0.001], [PD.m1.m.reduce((a, b) => a + b) / 4, PD.m1.thr, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Toplam gaz ${fmt(PD.m2.thr, 2)}; PID sağa yatış için ${fmt(PD.m2.roll, 2)}, sağa dönüş (yaw) için ${fmt(PD.m2.yaw, 2)} istiyor (pitch 0). M1 ve M3 saat yönünün tersine, M2 ve M4 saat yönünde dönüyor. Motor komutlarını bul ve yaw’un neden yükseklik değiştirmediğini açıkla.`,
      hint: 'Sağa yaw: saat tersi dönenler (M1, M3) hızlanır.',
      solution: [
        'Saat tersi dönen pervaneler gövdeye saat yönünde tepki torku verir; onları hızlandırmak gövdeyi sağa (saat yönünde) döndürür.',
        `M1 = ${fmt(PD.m2.thr, 2)} − ${fmt(PD.m2.roll, 2)} + ${fmt(PD.m2.yaw, 2)} = ${fmt(PD.m2.m[0], 2)}; M2 = ${fmt(PD.m2.thr, 2)} − ${fmt(PD.m2.roll, 2)} − ${fmt(PD.m2.yaw, 2)} = ${fmt(PD.m2.m[1], 2)}.`,
        `M3 = ${fmt(PD.m2.thr, 2)} + ${fmt(PD.m2.roll, 2)} + ${fmt(PD.m2.yaw, 2)} = ${fmt(PD.m2.m[2], 2)}; M4 = ${fmt(PD.m2.thr, 2)} + ${fmt(PD.m2.roll, 2)} − ${fmt(PD.m2.yaw, 2)} = ${fmt(PD.m2.m[3], 2)}.`,
        'Yaw katkıları iki motorda +, ikisinde −: toplamı sıfır. Toplam itki değişmediği için drone yükselmez ya da alçalmaz.',
      ],
      answer: mm(PD.m2.m),
      verify: [[PD.m2.m[2], 0.45, 0.001], [PD.m2.m[1], 0.35, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Pilot çubuğu bir anda iter: hedef bir döngü içinde (dt = ${fmt(PD.kk.dt, 3)} s) 0’dan ${PD.kk.jump} °/s’ye sıçrıyor. Kd = 1·10⁻⁵, Kp = ${fmt(PD.kk.kp, 3)}. D terimi hatanın türevinden hesaplansaydı o turda ne kadar olurdu? Ölçümden hesaplanınca ne olur? P ile karşılaştır.`,
      hint: 'Hata türevi = Δhata / dt; ölçüm bu turda değişmedi.',
      solution: [
        `Hata türevi: ${PD.kk.jump} / ${fmt(PD.kk.dt, 3)} = ${bin(PD.kk.jump / PD.kk.dt)} °/s².`,
        `Hatadan D: 1·10⁻⁵ × ${bin(PD.kk.jump / PD.kk.dt)} = ${fmt(PD.kk.Derr, 2)} (tek turluk dev bir tekme).`,
        `P: ${fmt(PD.kk.kp, 3)} × ${PD.kk.jump} = ${fmt(PD.kk.P, 2)}. D tekmesi P’nin ${fmt(PD.kk.Derr / PD.kk.P, 1)} katı: motorlar bir an doyar, gövde sarsılır.`,
        'Ölçümden D: jiroskop bu turda sıçramadığı için (ölçüm − önceki) ≈ 0 → D ≈ 0. Sönüm etkisi sonraki turlarda ölçüm değiştikçe aynen çalışır.',
      ],
      answer: `Hatadan D ≈ ${fmt(PD.kk.Derr, 2)} (P = ${fmt(PD.kk.P, 2)}); ölçümden D ≈ 0`,
      verify: [[PD.kk.Derr, 1.0, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Motorlar doymuşken (tam gaz) drone hedefe ulaşamıyor ve hata ${PD.wu.e} °/s olarak ${fmt(PD.wu.t, 1)} s sürüyor. Ki = ${fmt(PD.wu.ki, 2)}, dt = ${fmt(PD.wu.dt, 3)} s. I terimi dondurulmazsa bu sürede ne kadar birikir? Bunun sonucu ne olur?`,
      hint: 'Her turda Ki·hata·dt eklenir; tur sayısı = süre / dt.',
      solution: [
        `Tur sayısı: ${fmt(PD.wu.t, 1)} / ${fmt(PD.wu.dt, 3)} = ${Math.round(PD.wu.t / PD.wu.dt)}.`,
        `Tur başına artış: ${fmt(PD.wu.ki, 2)} × ${PD.wu.e} × ${fmt(PD.wu.dt, 3)} = ${fmt(PD.wu.ki * PD.wu.e * PD.wu.dt, 4)}.`,
        `Toplam: ${Math.round(PD.wu.t / PD.wu.dt)} × ${fmt(PD.wu.ki * PD.wu.e * PD.wu.dt, 4)} = ${fmt(PD.wu.loop, 3)} (= Ki·hata·süre).`,
        'Bu birikim motorlar zaten doyduğu için işe yaramaz; hedefe varıldığında I hâlâ büyüktür ve drone hedefi aşıp aynı yöne itmeye devam eder (windup). Çözüm: doyumda I’yı dondurmak ya da sınırlamak.',
      ],
      answer: `I ≈ ${fmt(PD.wu.loop, 2)} birikir; hedefi geçince uzun süreli aşım (windup)`,
      verify: [[PD.wu.loop, PD.wu.ki * PD.wu.e * PD.wu.t, 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Oran darbesi grafiğinde cevap hedefe çok hızlı çıkıyor, %30 aşım yapıyor ve hedef çevresinde saniyede yaklaşık 12 kez titreyerek birkaç kez salınıyor. Bu ölçümü yorumla: hangi terimler sorumlu olabilir, sırayla ne denersin?',
      hint: 'Az sönümlü sistem.',
      solution: [
        'Hızlı yükselme + büyük aşım + salınım: sistem az sönümlü. İtişi veren P (ve FF) güçlü, freni veren D zayıf.',
        'İlk deneme: D’yi artır (sönüm). Aşım ve salınım azalmazsa P’yi bir adım azalt.',
        'Aşım çubuk hareketinin hemen ardından geliyorsa FF’yi biraz kıs.',
        'Her denemede tek değeri değiştir, darbeyi yeniden çalıştır ve aşım/salınım metriklerini karşılaştır. Hedef: aşım < %10–12, salınım ≤ 1.',
        'Değerlendirme: az sönüm teşhisi, D-P-FF sırası, tek değişken kuralı.',
      ],
      answer: 'Az sönüm: P/FF fazla, D az. Önce D’yi artır, sonra gerekirse P’yi, son olarak FF’yi azalt; her seferinde tek değer.',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Bir uçuştan sonra motorlar elle tutulamayacak kadar sıcak, videoda ince bir titreşim var; drone ise kararlı uçuyor. Hangi terimden şüphelenirsin? Neden, ve gerçek uçuş kartları bu sorunu nasıl azaltır?',
      hint: 'Türev gürültüyü büyütür.',
      solution: [
        'Şüpheli: D terimi fazla.',
        'D, ölçümün değişim hızına bakar; jiroskop gürültüsü ve gövde titreşimi yüksek frekanslı olduğundan türevi büyüktür. D bu gürültüyü motor komutuna taşır.',
        'Motorlar saniyede yüzlerce kez küçük düzeltmeler yapar: ısı ve titreşim artar, drone yine de kararlı görünür.',
        'Gerçek kartlarda D-terimi alçak geçiren filtreden geçirilir ve ölçümden (setpoint’ten değil) alınır; D gereğinden fazla açılmaz. Mekanik titreşim kaynakları (eğik pervane, gevşek kol) da kontrol edilir.',
      ],
      answer: 'D fazla: gürültüyü motorlara taşır; D’yi azalt, D filtresini kullan, mekanik titreşimi gider.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Açı modunda rüzgârlı havada drone hep birkaç derece yatık kalıyor ve bunu düzeltmiyor. Hangi terim eksik ya da zayıftır? Bu terim doymuş motorlarda neden dondurulur?',
      hint: 'Sürekli bir dış etki.',
      solution: [
        'Sürekli bir dış etki (rüzgâr, ağırlık merkezinin kayması) P ile tam karşılanamaz: P küçük bir kalıcı hatayla dengeye gelir.',
        'I terimi hata sürdükçe birikir ve kalıcı hatayı sıfıra indirene kadar komutu artırır: eksik/zayıf olan I’dır.',
        'Motorlar doyduğunda komut artırılamaz; I birikmeye devam ederse hedefe varılınca büyük bir fazlalık kalır ve drone hedefi aşar (windup). Bu yüzden doyumda I dondurulur.',
      ],
      answer: 'I terimi; doyumda dondurulur ki windup (birikip aşım yaptırma) olmasın.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Yeni yapılmış bir drone için PID ayar prosedürü tasarla. Hedefler: oran darbesinde aşım < %12, en çok bir salınım, motorlar ılık. Hangi sırayla hangi terimi ayarlarsın, her adımda neye bakarsın, güvenlik için ne yaparsın?',
      hint: 'Önce iç döngü; tek değişken; metrikler.',
      solution: [
        'Hazırlık: mekanik kontrol (pervaneler düzgün, kollar sıkı), hazır dengeli bir profil, açık alan ve düşük irtifa; ilk testler pervanesiz masada değil, güvenli alanda.',
        'Adım 1 – İç döngü P: oran darbesini çalıştır; cevap yavaşsa P’yi artır, hızlı titreşim/aşım başlayınca bir adım geri al.',
        'Adım 2 – D: aşımı D ile söndür; motor sıcaklığını kontrol et, sıcaksa D’yi azalt ya da filtreyi güçlendir.',
        'Adım 3 – FF: çubuk tepkisi geçse FF ekle; aşım FF’den geliyorsa azalt.',
        'Adım 4 – I: askıda kayma/kalıcı yatıklık varsa I’yı artır; yavaş salınım başlarsa azalt.',
        'Adım 5 – Dış döngü: açı adımıyla açı kazancını ayarla.',
        'Her adımda tek değer değiştir; aşım, yükselme ve oturma süresi, salınım sayısını tabloya yaz ve karşılaştır.',
      ],
      answer: 'Mekanik kontrol → iç döngü P → D (sönüm, sıcaklık) → FF → I → dış döngü; tek değişken, metrik kaydı, güvenli alan.',
    },
    {
      kind: 'kavram', diff: 1,
      q: 'PID’e eklenen FF (ileri besleme) terimi neye tepki verir? P’den farkı nedir? Bir sürücü benzetmesiyle açıkla.',
      hint: 'Hata oluşmasını beklemek gerekiyor mu?',
      solution: [
        'FF, çubuğun (hedefin) değişimine doğrudan tepki verir: pilot çubuğu oynatır oynatmaz motorlara komut gider.',
        'P ise ancak hata oluştuktan sonra, hatayla orantılı tepki verir; yani her zaman biraz geç kalır.',
        'Benzetme: P, şeritten kaydığını görünce direksiyonu çeviren sürücüdür; FF, virajı görüp direksiyonu önceden çeviren sürücüdür.',
        'FF fazla olursa çubuk hareketinin ardından aşım görülür; P’den bağımsız ayarlanır.',
      ],
      answer: 'FF hedefin (çubuğun) değişimine hatayı beklemeden tepki verir; P ise oluşan hataya tepki verir.',
    },
  ],
};

// ------------------------------------------------------------------ 21.5 Uçuş modları
const MD = (() => {
  const dr = { w: 4, t: 7 };
  dr.d = dr.w * dr.t;
  const a15 = { th: 15 };
  a15.a = G * Math.tan(rad(a15.th));
  const a25 = { th: 25, v: 15 };
  a25.a = G * Math.tan(rad(a25.th));
  a25.t = a25.v / a25.a;
  a25.s = (a25.v * a25.v) / (2 * a25.a);
  const bank = { th: 35, hover: 0.4 };
  bank.k = 1 / Math.cos(rad(bank.th));
  bank.gaz = bank.hover * Math.sqrt(bank.k);
  const tw = { r: 2, th: 45 };
  tw.thMax = deg(Math.acos(1 / tw.r));
  tw.k45 = 1 / Math.cos(rad(tw.th));
  const fs = { v: 15, t: 0.5, w: 5, tw: 8 };
  fs.d1 = fs.v * fs.t;
  fs.d2 = fs.w * fs.tw;
  fs.d = fs.d1 + fs.d2;
  const ang = { th: 10, t: 5 };
  ang.a = G * Math.tan(rad(ang.th));
  ang.v = ang.a * ang.t;
  return { dr, a15, a25, bank, tw, fs, ang };
})();

const L_MOD = {
  id: 'l21-mod',
  intro: [
    { h: 'Uçuş modları: çubuk neyi ister?' },
    { table: { head: ['Mod', 'Çubuk ne ister', 'Sensör', 'Bırakınca'], rows: [['Akro (oran)', 'dönüş hızı', 'jiroskop', 'olduğu açıda kalır'], ['Açı', 'eğim açısı', 'jiro + ivmeölçer', 'düzleşir, rüzgârla sürüklenir'], ['İrtifa tut', 'açı + tırmanma hızı', '+ barometre', 'yükseklik sabit'], ['Konum tut (GPS)', 'yer hızı', '+ GPS/pusula', 'yerinde durur']] } },
    { p: 'Her satır bir **döngü** ve bir **sensör** ekler: akroda yalnız iç döngü (oran PID) çalışır; açı modu açı döngüsünü, irtifa tut yükseklik döngüsünü, konum tut konum/hız döngüsünü ekler. Her yeni döngü pilotun yükünü azaltır ama yeni bir sensöre güvenir; o sensör yoksa ya da bozulursa mod da çalışmaz (ör. kapalı salonda GPS).' },
    { h: 'Drone nasıl ilerler?' },
    { p: 'Pervaneler gövdenin “yukarı”sına iter. Drone θ kadar yatırılınca itkinin dikey bileşeni T·cos θ ağırlığı taşımalı, yatay bileşeni T·sin θ drone’u hızlandırır. İkisini bölünce yatay ivme çıkar; aynı yükseklikte kalmak için toplam itki 1/cos θ katına çıkmalıdır.' },
    { formula: 'a = g · tan θ        T = W / cos θ', where: 'a: yatay ivme (m/s²), θ: eğim açısı, W: ağırlık, T: gereken toplam itki' },
    { fig: plot({ series: [{ fn: (x) => G * Math.tan(rad(x)), label: 'a = g·tan θ', color: '#38bdf8' }], x0: 0, x1: 50, y0: 0, y1: 12, xlabel: 'eğim (°)', ylabel: 'ivme (m/s²)', marks: [{ x: 45, y: G, label: '45° → 9,81' }] }), caption: '45°’de drone yerçekimi ivmesi kadar hızlanır.' },
    { h: 'Kumanda ve güvenlik' },
    { p: '**Mode 2**: sol çubuk gaz (yukarı/aşağı) ve yaw (sola/sağa dönüş), sağ çubuk pitch (ileri/geri) ve roll (yana yatma). Uçuş kartı ancak gaz sıfır ve drone düzken (≈ 25°’den az eğik) **silahlanır**; pil çok düşükse ya da konum modunda GPS yoksa silahlanmaz. Kumanda sinyali kesilirse (**failsafe**) drone iner, GPS varsa eve döner.' },
    { box: 'mistake', text: 'Akroda çubuğu bırakınca drone’un düzleşmesini beklemek (akroda bırakmak “dönmeyi bırak” demektir) ve açı modunu konum tutma sanmak (düz duran drone da rüzgârla sürüklenir).' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Akro modunda ve açı modunda sağ çubuğu bir süre itip sonra bıraktığında drone ne yapar? Farkı “çubuk neyi ister” sorusuyla açıkla.',
      hint: 'Akroda çubuk dönüş hızı, açı modunda eğim açısı ister.',
      solution: [
        'Akro: çubuk dönüş hızı ister. İtince drone döner; bırakınca istenen hız sıfır olur, drone dönmeyi bırakır ama o anki eğimde kalır ve o yöne hızlanmayı sürdürür.',
        'Açı: çubuk eğim açısı ister. İtince drone belli bir açıya yatar; bırakınca istenen açı sıfırdır, drone düzleşir.',
        'Açı modunda düzleşen drone konumunu tutmaz: rüzgâr onu sürükler. Eğimi geri almak akroda pilotun işidir.',
      ],
      answer: 'Akro: bırakınca o eğimde kalır; açı: bırakınca düzleşir (ama sürüklenebilir).',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Açı modunda bırakılan drone ${MD.dr.w} m/s rüzgârda ${MD.dr.t} s boyunca rüzgârla aynı hızda sürükleniyor. Ne kadar kayar? Hangi mod bunu önler?`,
      hint: 'Yol = hız × süre.',
      solution: [
        `Kayma = ${MD.dr.w} × ${MD.dr.t} = ${MD.dr.d} m.`,
        'Açı modu yalnızca gövdeyi düz tutar; konumu tutmak için GPS’li konum tut modu gerekir (GPS kaymayı ölçer ve drone’u rüzgâra karşı yatırır).',
      ],
      answer: `${MD.dr.d} m; konum tut (GPS) önler`,
      verify: [[MD.dr.d, 28, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Drone yüksekliğini koruyarak ${MD.a15.th}° öne yatırıldı. Yatay ivmesi kaç m/s²’dir? (g = 9,81 m/s²)`,
      hint: 'a = g·tan θ.',
      solution: [
        `tan ${MD.a15.th}° = ${fmt(Math.tan(rad(MD.a15.th)), 4)}.`,
        `a = 9,81 × ${fmt(Math.tan(rad(MD.a15.th)), 4)} = ${fmt(MD.a15.a, 2)} m/s².`,
      ],
      answer: `≈ ${fmt(MD.a15.a, 2)} m/s²`,
      verify: [[MD.a15.a, (G * Math.sin(rad(15))) / Math.cos(rad(15)), 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Duran drone ${MD.a25.th}° eğimle (yüksekliği koruyarak) hızlanıyor. ${MD.a25.v} m/s’ye kaç saniyede ulaşır ve bu sürede kaç metre yol alır? Hava direncini yok say.`,
      hint: 'a = g·tan θ; t = v/a; s = v²/(2a).',
      solution: [
        `a = 9,81 × tan ${MD.a25.th}° = ${fmt(MD.a25.a, 3)} m/s².`,
        `t = ${MD.a25.v} / ${fmt(MD.a25.a, 3)} = ${fmt(MD.a25.t, 2)} s.`,
        `s = ${MD.a25.v}² / (2 × ${fmt(MD.a25.a, 3)}) = ${fmt(MD.a25.s, 1)} m.`,
        'Gerçekte hava direnci hız arttıkça büyür; drone bu hıza biraz daha geç ulaşır.',
      ],
      answer: `≈ ${fmt(MD.a25.t, 1)} s, ≈ ${fmt(MD.a25.s, 1)} m`,
      verify: [[MD.a25.t, 3.279, 0.002], [MD.a25.s, (MD.a25.v * MD.a25.t) / 2, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone askıda %${fmt(MD.bank.hover * 100, 0)} gazla duruyor. ${MD.bank.th}° yatık bir dönüşte yükseklik kaybetmemesi için toplam itki kaç katına çıkmalı? İtkinin gazın karesiyle arttığını varsayarak gereken gazı tahmin et.`,
      hint: 'T = W / cos θ; gaz ∝ √itki.',
      solution: [
        `İtki çarpanı: 1 / cos ${MD.bank.th}° = 1 / ${fmt(Math.cos(rad(MD.bank.th)), 4)} = ${fmt(MD.bank.k, 3)} (%${fmt((MD.bank.k - 1) * 100, 1)} artış).`,
        `Gaz: ${fmt(MD.bank.hover, 2)} × √${fmt(MD.bank.k, 3)} = ${fmt(MD.bank.hover, 2)} × ${fmt(Math.sqrt(MD.bank.k), 3)} = ${fmt(MD.bank.gaz, 3)} → ≈ %${fmt(MD.bank.gaz * 100, 0)}.`,
        'Açı modunda bu artışı gaz çubuğuyla pilot verir; irtifa tut ve konum tut modlarında yükseklik döngüsü kendisi ekler.',
      ],
      answer: `İtki × ${fmt(MD.bank.k, 3)}; gaz ≈ %${fmt(MD.bank.gaz * 100, 0)}`,
      verify: [[MD.bank.k, 1.2208, 0.001], [MD.bank.gaz, 0.442, 0.002]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `T/W oranı ${MD.tw.r} olan bir drone yüksekliğini koruyarak en çok kaç derece yatabilir? ${MD.tw.th}° eğimde askıdakinin kaç katı itki gerekir?`,
      hint: 'cos θ_maks = 1 / (T/W).',
      solution: [
        'Yükseklik korunurken T·cos θ = W olmalı; en büyük itki T = (T/W)·W.',
        `cos θ_maks = 1 / ${MD.tw.r} = ${fmt(1 / MD.tw.r, 2)} → θ_maks = ${fmt(MD.tw.thMax, 0)}°.`,
        `${MD.tw.th}°’de: 1 / cos ${MD.tw.th}° = ${fmt(MD.tw.k45, 3)} kat itki.`,
        'Daha fazla yatarsa itki ağırlığı taşıyamaz ve drone alçalır.',
      ],
      answer: `θ_maks = ${fmt(MD.tw.thMax, 0)}°; 45°’de ${fmt(MD.tw.k45, 2)} kat`,
      verify: [[MD.tw.thMax, 60, 0.001], [MD.tw.k45, Math.SQRT2, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Drone ${MD.fs.v} m/s ile uzaklaşırken kumanda sinyali kesiliyor. Kart ${fmt(MD.fs.t, 1)} s haber alamayınca failsafe’e geçiyor. Drone GPS’siz ve açı modunda; failsafe’te düzleşip yerinde inmeye başlıyor ama ${MD.fs.w} m/s rüzgâr onu ${MD.fs.tw} s boyunca sürüklüyor. Toplam ne kadar yol alır? GPS’li drone neden başka davranır?`,
      hint: 'İki aşama: karar süresi ve sürüklenme.',
      solution: [
        `Karar süresince: ${MD.fs.v} × ${fmt(MD.fs.t, 1)} = ${fmt(MD.fs.d1, 1)} m.`,
        `Sürüklenme: ${MD.fs.w} × ${MD.fs.tw} = ${MD.fs.d2} m.`,
        `Toplam ≈ ${fmt(MD.fs.d, 1)} m (frenleme mesafesini ihmal ettik; gerçekte biraz daha fazla).`,
        'GPS’li drone failsafe’te eve döner (ya da konumunu tutarak iner): rüzgârın sürüklemesini GPS ile ölçüp düzeltir.',
      ],
      answer: `≈ ${fmt(MD.fs.d, 1)} m`,
      verify: [[MD.fs.d, 47.5, 0.0001]],
    },
    {
      kind: 'yorum', diff: 3,
      q: `İki pilot sağ çubuğu yarıya kadar ileri itip 5 s tutuyor. Biri konum tut modunda (çubuk 4 m/s hız istiyor), öteki açı modunda (çubuk ${MD.ang.th}° eğim istiyor). 5 s sonunda hızlarını karşılaştır ve sonucu yorumla (hava direncini yok say).`,
      hint: 'Konum tutta çubuk hız, açı modunda eğim ister; eğim sabit ivme demektir.',
      solution: [
        'Konum tut: kart hızı 4 m/s’ye getirir ve orada tutar; 5 s sonunda hız ≈ 4 m/s.',
        `Açı modu: sabit ${MD.ang.th}° eğim sabit ivme verir: a = 9,81 × tan ${MD.ang.th}° = ${fmt(MD.ang.a, 2)} m/s².`,
        `5 s sonunda v = ${fmt(MD.ang.a, 2)} × ${MD.ang.t} = ${fmt(MD.ang.v, 1)} m/s ve hâlâ artıyor (gerçekte hava direnci bir yerde sınırlar).`,
        'Yorum: açı modunda çubuğu tutmak sürekli hızlanma demektir; pilot hızı ters çubukla kendisi keser. Konum tut modunda çubuk doğrudan hız ayarıdır: yeni başlayanlar için daha kolay.',
      ],
      answer: `Konum tut ≈ 4 m/s’de sabit; açı modu ≈ ${fmt(MD.ang.v, 1)} m/s ve artıyor`,
      verify: [[MD.ang.v, 8.649, 0.002]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Kapalı bir spor salonunda drone uçuracaksın. Hangi modlar çalışır, hangisi çalışmaz? Neden? Uçuş kartı konum modunda silahlanmayı reddederse bunu nasıl yorumlarsın?',
      hint: 'Her mod hangi sensöre dayanır?',
      solution: [
        'Akro (jiroskop) ve açı (jiroskop + ivmeölçer) çalışır.',
        'İrtifa tut barometreyle çalışır (kapalı alanda kapı açılması gibi basınç değişimleri küçük sapma yaratabilir; varsa lidar daha iyidir).',
        'Konum tut çalışmaz: bina içinde GPS sinyali yoktur, konum döngüsünün ölçümü olmaz.',
        'Kartın silahlanmayı reddetmesi doğru bir güvenlik davranışıdır: mod dayandığı sensör olmadan çalışamaz. Açı moduna geçip uçmak gerekir.',
      ],
      answer: 'Akro, açı (ve irtifa tut) çalışır; konum tut GPS olmadığı için çalışmaz, kart bu yüzden silahlanmaz.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Uçuş kartının silahlanmayı reddettiği dört durumu yaz ve her birinin hangi kazayı önlediğini açıkla.',
      hint: 'Gaz, eğim, pil, sensör.',
      solution: [
        'Gaz çubuğu sıfırda değil: motorlar bir anda yüksek devirle başlamasın, drone sıçramasın.',
        'Gövde ≈ 25°’den fazla eğik: devrilmiş ya da elde tutulan drone’un pervaneleri dönmesin.',
        'Pil hücre gerilimi çok düşük: havada pil bitip drone düşmesin.',
        'Konum modunda GPS yok: mod dayandığı sensör olmadan çalışamaz, drone kontrolsüz kaymasın.',
      ],
      answer: 'Gaz sıfır değil, eğim > 25°, pil düşük, konum modunda GPS yok.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Drone kulübüne yeni katılan öğrenciler için bir uçuş eğitimi planı tasarla: hangi modla başlarlar, hangi sırayla ilerlerler, failsafe ve güvenlik ayarları ne olmalı? Her kararı gerekçelendir.',
      hint: 'Kolaydan zora: konum tut → irtifa tut → açı → akro.',
      solution: [
        'Aşama 1 – Konum tut: çubuklar hız ister, bırakınca drone durur. Öğrenci yönlenmeyi ve Mode 2 çubuk düzenini öğrenir.',
        'Aşama 2 – İrtifa tut: yatayda açı modu gibi davranır; rüzgârla sürüklenmeyi düzeltmeyi öğrenir, gaz yükü yoktur.',
        'Aşama 3 – Açı: gaz da öğrencidedir; dönüşte gaz vermeyi (itki 1/cos θ) öğrenir.',
        'Aşama 4 – Akro: yalnız deneyimli öğrenciler; önce simülatörde.',
        'Failsafe: GPS’li drone’da “eve dön”, yetersiz GPS’te “yerinde in”; eve dönüş yüksekliği çevredeki engellerden yüksek; düşük pil uyarısı ve otomatik iniş eşiği.',
        'Güvenlik: açık alan, insanlardan uzak kalkış, silahlanmadan önce pervane çevresini kontrol, eğitmenin her an devralabileceği bir anahtar, öğrencinin her an açı moduna geçebilmesi.',
      ],
      answer: 'Konum tut → irtifa tut → açı → akro (simülatörde); failsafe eve dön/in, düşük pil inişi, açık alan ve devralma imkânı.',
    },
    {
      kind: 'kavram', diff: 1,
      q: 'Mode 2 kumandada sol ve sağ çubukların yukarı-aşağı ve sağa-sola hareketleri drone’un hangi eksenlerini denetler? Hangi çubuk yaysızdır ve neden?',
      hint: 'Gaz çubuğu bıraktığın yerde kalır.',
      solution: [
        'Sol çubuk yukarı/aşağı: gaz (yükseklik/itki). Sol çubuk sağa/sola: yaw (kendi ekseninde dönüş).',
        'Sağ çubuk yukarı/aşağı: pitch (ileri/geri). Sağ çubuk sağa/sola: roll (yana yatma).',
        'Gaz çubuğu yaysızdır; bıraktığın yerde kalır, böylece askı gazını sürekli tutmak zorunda kalmazsın. Diğer üç eksen yayla ortaya döner.',
      ],
      answer: 'Sol: gaz + yaw; sağ: pitch + roll. Gaz çubuğu yaysızdır, bırakılan yerde kalır.',
    },
  ],
};

// ------------------------------------------------------------------ 21.6 Otonom görev kodu
const GV = (() => {
  const ln = { x: 9, y: 12, v: 3 };
  ln.d = hyp(ln.x, ln.y);
  ln.t = ln.d / ln.v;
  const fw = { x: 2, y: -1, h: 120, m: 8 };
  fw.nx = fw.x + fw.m * Math.cos(rad(fw.h));
  fw.ny = fw.y + fw.m * Math.sin(rad(fw.h));
  const br = { a: 1.5, v1: 4, v2: 6 };
  br.d1 = (br.v1 * br.v1) / (2 * br.a);
  br.d2 = (br.v2 * br.v2) / (2 * br.a);
  const rt = { pts: [[0, 0], [12, 0], [12, 9], [0, 9]], v: 3 };
  rt.L = rt.pts.slice(1).reduce((s, p, i) => s + hyp(p[0] - rt.pts[i][0], p[1] - rt.pts[i][1]), 0);
  rt.t = rt.L / rt.v;
  const pw = { L: 600, v: 5, extra: 60, I: 18, mah: 3000, lim: 0.7 };
  pw.t = pw.L / pw.v + pw.extra;
  pw.used = (pw.I * pw.t) / 3600 * 1000;
  pw.limit = pw.mah * pw.lim;
  return { ln, fw, br, rt, pw };
})();

const L_GOREV = {
  id: 'l21-gorev',
  intro: [
    { h: 'İki katman: görev kodu ve uçuş kartı' },
    { p: 'Otonom görevde rotayı kod verir, dengeyi ve konumu **uçuş kartı** tutar (PID ve konum döngüleri). Kod Arduino’ya benzer: `setup()` bir kez çalışır. Hareket komutları **engelleyicidir**: `git(x, y, h)` drone hedefe varmadan (ya da zaman aşımı olmadan) dönmez, sonraki satır beklenir. Konumlar metredir: **X doğu, Y kuzey, h kalkış noktasına göre yükseklik**. Uçuş kartı engelleri görmez; yolu düşünmek görev kodunun işidir.' },
    { table: { head: ['Komut', 'Ne yapar'], rows: [['kalkis(h)', 'silahlan, h metreye tırman'], ['git(x, y, h)', 'noktaya uç (hizAyarla ile hız)'], ['ileri(m), don(°)', 'burnun yönüne göre hareket'], ['bekle(ms)', 'yerinde bekle'], ['in()', 'bulunduğu yere in, motorları kapat'], ['yukBirak()', 'paketi bırak'], ['konumX(), konumY(), irtifa(), yon(), pil()', 'durum oku; yon(): 0° = doğu, 90° = kuzey']] } },
    { p: '`git()` yatayda yaklaşık 0,35 m’den yakın, yükseklik farkı 0,25 m’den az ve hız 0,6 m/s’nin altındayken “vardım” der. `ileri(m)` burnun baktığı yöne m metre gider: Δx = m·cos(yön), Δy = m·sin(yön).' },
    { h: 'Rota ve süre' },
    { p: 'Güvenli sıra: **yüksel → yatay git → hedefin üstünde alçal → bekle → in**. Halkadan geçmek için halkanın önündeki ve arkasındaki noktaları sırayla ver. Drone her noktada yavaşlayıp oturduğu için kısa ayaklarda süreyi hız değil nokta sayısı belirler: fren mesafesi hızın karesiyle büyür.' },
    { formula: 'süre ≥ rota uzunluğu / hız        fren mesafesi d = v² / (2a)', where: 'a: uçuş kartının planladığı yavaşlama (atölyede ≈ 1,5 m/s²)' },
    { box: 'mistake', text: '`kalkis()` çağırmadan `git()` yazmak (drone silahlı değildir) ve yatay giderken aynı komutta alçalmak: `git(18, 12, 1)` drone’u hedefe çapraz indirir, yoldaki binaya çarptırır. Yüksekliği hedefin üstünde ayrı bir komutla değiştir.' },
    { box: 'warn', text: 'Gerçek otonom uçuşta kumanda elinde, elle moda geçmeye hazır ol; görevi pilin en çok %70’iyle planla ki dönüşe pay kalsın.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: '`git(x, y, h)` komutunun “engelleyici” olması ne demektir? Görev kodu ile uçuş kartının görev paylaşımını açıkla.',
      hint: 'Sonraki satır ne zaman çalışır?',
      solution: [
        'Engelleyici: komut drone hedefe varana (ya da zaman aşımına) kadar geri dönmez; sonraki satır ancak ondan sonra çalışır. Böylece görev sıralı bir tarif gibi yazılır.',
        'Görev kodu yalnızca hedefleri verir: nereye, hangi yükseklikte, hangi hızla, ne zaman bekleyerek.',
        'Uçuş kartı arka planda dengeyi (PID), yüksekliği ve konumu tutar; hedefe nasıl gidileceğini o yönetir.',
        'Uçuş kartı engel görmez: yolu güvenli planlamak görev kodunun sorumluluğudur.',
      ],
      answer: 'Komut bitmeden sonraki satır çalışmaz; kod hedef verir, uçuş kartı dengeyi ve konumu tutar.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Drone (0, 0)’dan (${GV.ln.x}, ${GV.ln.y})’ye ${GV.ln.v} m/s ile düz uçuyor. Yol kaç metre, en az kaç saniye sürer (hızlanma/yavaşlama hariç)?`,
      hint: 'Pisagor.',
      solution: [
        `Uzaklık: √(${GV.ln.x}² + ${GV.ln.y}²) = √${GV.ln.x ** 2 + GV.ln.y ** 2} = ${fmt(GV.ln.d, 0)} m.`,
        `Süre: ${fmt(GV.ln.d, 0)} / ${GV.ln.v} = ${fmt(GV.ln.t, 0)} s.`,
      ],
      answer: `${fmt(GV.ln.d, 0)} m, ${fmt(GV.ln.t, 0)} s`,
      verify: [[GV.ln.d, 15, 0.0001], [GV.ln.t, 5, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone (${GV.fw.x}, ${fmt(GV.fw.y, 0)}) noktasında, burnu ${GV.fw.h}° yönüne bakıyor (0° = doğu, 90° = kuzey). \`ileri(${GV.fw.m})\` komutundan sonra hangi noktadadır?`,
      hint: 'Δx = m·cos(yön), Δy = m·sin(yön).',
      solution: [
        `Doğu bileşeni: ${GV.fw.m} × cos ${GV.fw.h}° = ${GV.fw.m} × (${fmt(Math.cos(rad(GV.fw.h)), 3)}) = ${fmt(GV.fw.m * Math.cos(rad(GV.fw.h)), 2)} m.`,
        `Kuzey bileşeni: ${GV.fw.m} × sin ${GV.fw.h}° = ${GV.fw.m} × ${fmt(Math.sin(rad(GV.fw.h)), 3)} = ${fmt(GV.fw.m * Math.sin(rad(GV.fw.h)), 2)} m.`,
        `Yeni konum: x = ${GV.fw.x} + (${fmt(GV.fw.m * Math.cos(rad(GV.fw.h)), 2)}) = ${fmt(GV.fw.nx, 2)}; y = ${fmt(GV.fw.y, 0)} + ${fmt(GV.fw.m * Math.sin(rad(GV.fw.h)), 2)} = ${fmt(GV.fw.ny, 2)}.`,
        '120°, kuzeyin 30° batısıdır (kuzeybatı çeyreği): drone biraz batıya, daha çok kuzeye gider; sonuç bununla uyumlu.',
      ],
      answer: `≈ (${fmt(GV.fw.nx, 2)}; ${fmt(GV.fw.ny, 2)})`,
      verify: [[GV.fw.nx, -2, 0.001], [GV.fw.ny, -1 + 4 * Math.sqrt(3), 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Uçuş kartı hedefe yaklaşırken ${fmt(GV.br.a, 1)} m/s² ile yavaşlıyor. \`hizAyarla(${GV.br.v1})\` ve \`hizAyarla(${GV.br.v2})\` için fren mesafesi kaç metredir? Oranı yorumla.`,
      hint: 'd = v²/(2a).',
      solution: [
        `${GV.br.v1} m/s: ${GV.br.v1}² / (2 × ${fmt(GV.br.a, 1)}) = ${fmt(GV.br.d1, 2)} m.`,
        `${GV.br.v2} m/s: ${GV.br.v2}² / (2 × ${fmt(GV.br.a, 1)}) = ${fmt(GV.br.d2, 2)} m.`,
        `Oran ${fmt(GV.br.d2 / GV.br.d1, 2)} = (${GV.br.v2}/${GV.br.v1})²: hız 1,5 kat, fren yolu 2,25 kat.`,
        'Kısa ayaklarda drone en yüksek hıza hiç çıkamaz; hızı artırmak süreyi az kısaltır, nokta sayısını azaltmak daha çok kısaltır.',
      ],
      answer: `${fmt(GV.br.d1, 2)} m ve ${fmt(GV.br.d2, 2)} m (× ${fmt(GV.br.d2 / GV.br.d1, 2)})`,
      verify: [[GV.br.d1, 16 / 3, 0.001], [GV.br.d2, 12, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Görev rotası (0, 0) → (12, 0) → (12, 9) → (0, 9). Yatay hız ${GV.rt.v} m/s. Rota uzunluğu ve (hiç yavaşlamadan) en kısa süre nedir? Gerçek süre neden daha uzundur?`,
      hint: 'Ayakları topla.',
      solution: [
        'Ayaklar: 12 m (doğu), 9 m (kuzey), 12 m (batı).',
        `Toplam: ${fmt(GV.rt.L, 0)} m; süre ≥ ${fmt(GV.rt.L, 0)} / ${GV.rt.v} = ${fmt(GV.rt.t, 0)} s.`,
        'Gerçekte kalkış, iniş ve her köşede yavaşlayıp oturma (varış koşulu: hız < 0,6 m/s) süreyi uzatır.',
      ],
      answer: `${fmt(GV.rt.L, 0)} m, en az ${fmt(GV.rt.t, 0)} s`,
      verify: [[GV.rt.L, 33, 0.0001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: 'Bir tarla denetimi görevinin planı aşağıda. Görev ne kadar pil harcar? %70 kuralına uyuyor mu?',
      given: [`rota uzunluğu = ${GV.pw.L} m, seyir hızı = ${GV.pw.v} m/s`, `kalkış, iniş ve beklemeler = ${GV.pw.extra} s`, `ortalama akım = ${GV.pw.I} A`, `pil = ${bin(GV.pw.mah)} mAh`],
      hint: 'Süre × akım = harcanan yük.',
      solution: [
        `Süre: ${GV.pw.L} / ${GV.pw.v} + ${GV.pw.extra} = ${fmt(GV.pw.t, 0)} s.`,
        `Harcanan: ${GV.pw.I} A × ${fmt(GV.pw.t, 0)} s / 3600 = ${fmt(GV.pw.used / 1000, 2)} Ah = ${bin(GV.pw.used)} mAh.`,
        `%70 sınırı: 0,7 × ${bin(GV.pw.mah)} = ${bin(GV.pw.limit)} mAh. Harcanan pilin %${fmt((GV.pw.used / GV.pw.mah) * 100, 0)}’u: kurala uyuyor.`,
        'Rüzgârda akım artabilir; pay bu yüzden bırakılır.',
      ],
      answer: `≈ ${bin(GV.pw.used)} mAh (%${fmt((GV.pw.used / GV.pw.mah) * 100, 0)}); %70 sınırının altında`,
      verify: [[GV.pw.used, 900, 0.001]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Aşağıdaki görev kodunda iki hata var. Bul, sonuçlarını açıkla ve düzelt. (Hedef: 4 m yüksekliğindeki binanın arkasındaki (18, 12) pistine inmek.)',
      given: ['void setup() {', '  hizAyarla(3);', '  git(18, 12, 1);', '  in();', '}'],
      hint: 'Silahlanma ve çapraz alçalma.',
      solution: [
        'Hata 1: `kalkis()` çağrılmadan `git()` yazılmış. Drone silahlı değildir; kod “önce kalkis() çağır” hatasıyla durur.',
        'Hata 2: `git(18, 12, 1)` yatay giderken 1 m’ye alçalır: drone hedefe çapraz iner ve 4 m’lik binaya çarpar.',
        'Düzeltme: `kalkis(6); git(18, 12, 6); git(18, 12, 1.5); bekle(1500); in();`',
        'Önce binadan yükseğe çık, yatay git, hedefin üstünde alçal, sallanma dinsin diye bekle, in.',
      ],
      answer: 'kalkis() eksik; çapraz alçalma binaya çarptırır. Doğrusu: kalkis(6) → git(18,12,6) → git(18,12,1.5) → bekle(1500) → in().',
    },
    {
      kind: 'kod', diff: 2,
      q: 'Kodda `git(8, 0, 3);` satırından hemen sonra `Serial.println(konumX());` var ve ekranda 7,74 yazıyor. Kod hatalı mı? Değerin tam 8 olmamasının iki nedenini açıkla.',
      hint: 'Varış koşulu ve konum tahmini.',
      solution: [
        'Kod hatalı değildir.',
        'Neden 1: `git()` hedefe yatayda yaklaşık 0,35 m’den yakın, hızı 0,6 m/s’den küçük olunca “vardım” der; drone hedefin tam üstünde olmak zorunda değildir.',
        'Neden 2: `konumX()` gerçek konumu değil GPS’e dayalı **tahmini** verir; GPS yaklaşık 1 m oynar.',
        'Hassas iş gerekiyorsa hedefin üstünde `bekle()` ile oturmasını beklemek ya da göreli bir sensör (kamera işareti) kullanmak gerekir.',
      ],
      answer: 'Hata yok: varış toleransı (~0,35 m) ve GPS tahmininin gürültüsü yüzünden.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Doğu-batı doğrultusunda geçilecek bir halka (10, 0) noktasında, merkezi 2 m yükseklikte. Drone (0, 0)’dan kalkıp halkadan doğuya doğru geçecek ve (20, 0)’a inecek. Görev kodunu tasarla ve her satırı gerekçelendir.',
      hint: 'Halkanın önüne ve arkasına nokta ver.',
      solution: [
        '`hizAyarla(2);` – halka yakınında düşük hız, salınım ve sapma küçük.',
        '`kalkis(2);` – halkanın yüksekliğine çık.',
        '`git(7, 0, 2);` – halkanın 3 m önüne, aynı doğrultuya: drone doğuya bakar ve yan sapması düzelir.',
        '`git(13, 0, 2);` – halkanın 3 m arkasına: önceki noktadan buraya düz çizgi halkanın ortasından geçer.',
        '`git(20, 0, 2); git(20, 0, 1); bekle(1500); in();` – hedefe git, üstünde alçal, otur, in.',
        'Ölçütler: halkanın iki yanında nokta, yüksekliğin halka merkeziyle eşleşmesi, iniş sırası.',
      ],
      answer: 'hizAyarla(2); kalkis(2); git(7,0,2); git(13,0,2); git(20,0,2); git(20,0,1); bekle(1500); in();',
    },
    {
      kind: 'yorum', diff: 3,
      q: 'Bir ekip halka parkurunu daha hızlı bitirmek için `hizAyarla(3)`’ü `hizAyarla(6)` yaptı ama tur süresi yalnızca biraz kısaldı ve drone bir halkayı sıyırdı. Rotada ayaklar 4–8 m. Bu sonucu fren mesafesiyle yorumla ve daha iyi bir yol öner.',
      hint: 'd = v²/(2a), a ≈ 1,5 m/s².',
      solution: [
        '6 m/s için fren mesafesi 6² / (2 × 1,5) = 12 m: 4–8 m’lik ayaklarda drone bu hıza hiç çıkamaz, hızlanıp hemen yavaşlar.',
        'Süreyi her noktada yavaşlayıp oturma belirler; hız ayarı bu kısmı değiştirmez, bu yüzden kazanç azdır.',
        'Yüksek hız köşelerde aşma (overshoot) ve yan sapmayı büyütür; drone halkayı sıyırır.',
        'Daha iyi yol: nokta sayısını azaltmak (gereksiz ara noktaları kaldırmak), halka önü/arkası noktalarını düz bir çizgide hizalamak, hızı halka yakınında düşük tutmak.',
      ],
      answer: 'Kısa ayaklarda drone yüksek hıza çıkamaz (fren yolu 12 m), süreyi duraklar belirler; hız sapmayı artırır. Nokta sayısını azalt.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Hassas inişte drone hedefe `git()` ile vardıktan hemen sonra `in()` denirse ne olur? `bekle(1500)` eklemek neyi düzeltir?',
      hint: 'Varış koşulu hız < 0,6 m/s; drone hâlâ biraz eğik.',
      solution: [
        '`git()` drone hâlâ biraz hareketli ve eğikken (hız < 0,6 m/s) döner.',
        'Hemen `in()` denirse drone bu artık hız ve salınımla alçalır, merkezden kayar.',
        '`bekle(1500)` sırasında konum döngüsü salınımı söndürür, drone hedefin üstünde oturur; iniş merkeze çok daha yakın olur.',
        'Endüstriyel teslimat dronları da “hedefin üstünde alçal, bekle, in” sırasını kullanır.',
      ],
      answer: 'Hemen inişte salınım ve artık hız drone’u merkezden kaydırır; bekleme salınımı söndürür.',
    },
  ],
};

// ------------------------------------------------------------------ 21.7 Engel algılama ve keşif uçuşu
const EN = (() => {
  const C = 3e8;
  const tof = { t: 16e-9 };
  tof.d = (C * tof.t) / 2;
  const tof2 = { d: 2.5 };
  tof2.t = (2 * tof2.d) / C;
  const s1 = { v: 3, tr: 0.25, a: 1.5 };
  s1.d = stopDist(s1.v, s1.tr, s1.a);
  const s2 = { v: 3, tr: 0.25, th: 25 };
  s2.a = G * Math.tan(rad(s2.th));
  s2.d = stopDist(s2.v, s2.tr, s2.a);
  const vm = { d: 2, tr: 0.3, a: 1.5 };
  vm.v = vMax(vm.d, vm.tr, vm.a);
  const dbl = { v1: 2, v2: 4, tr: 0.2, a: 1.5 };
  dbl.d1 = stopDist(dbl.v1, dbl.tr, dbl.a);
  dbl.d2 = stopDist(dbl.v2, dbl.tr, dbl.a);
  const ds = { range: 4, thr: 3.5, pay: 0.5, tr: 0.2, a: 1.5 };
  ds.d = ds.thr - ds.pay;
  ds.v = vMax(ds.d, ds.tr, ds.a);
  return { C, tof, tof2, s1, s2, vm, dbl, ds };
})();

const L_ENGEL = {
  id: 'l21-engel',
  intro: [
    { h: 'ToF: ışığın uçuş süresi' },
    { p: 'Ön engel sensörü (VL53L1X benzeri) kızılötesi bir darbe gönderir ve yansımanın dönüş süresini ölçer. Işık yolu iki kez (gidiş ve dönüş) katettiği için uzaklık süre çarpı ışık hızının yarısıdır. Menzil birkaç metredir ve ölçüm dar bir koni içinde, yalnızca sensörün (burnun) baktığı yönde yapılır. Atölyede `onMesafe()` öndeki engele uzaklığı (en çok 4 m; engel yoksa 4), `mesafeYon(a)` burundan a derece sağa (+) ya da sola (−) bakarak ölçer.' },
    { formula: 'd = c · t / 2', where: 'd: engele uzaklık (m), c ≈ 3·10⁸ m/s, t: gidiş-dönüş süresi (s). 1 m için t ≈ 6,7 ns' },
    { h: 'Durma mesafesi' },
    { p: 'Engeli görünce hemen duramazsın: önce kod döngüsü ve sensör gecikmesi kadar (tepki süresi t_r) aynı hızla gidersin, sonra a ivmesiyle frenlersin. Sabit a ile yavaşlayan cisim v/a saniyede durur, bu sürede ortalama v/2 hızla gider: fren yolu v²/(2a). Drone yatarak fren yapar; 25° eğimle a ≈ g·tan 25° ≈ 4,6 m/s² üst sınırdır, atölyede `git()` daha yumuşak (≈ 1,5 m/s²) yavaşlar.' },
    { formula: 'd = v · t_r + v² / (2a)', where: 'v: hız, t_r: tepki süresi, a: yavaşlama. Hız iki katına çıkınca fren yolu dört katına çıkar.' },
    { fig: plot({ series: [{ fn: (v) => stopDist(v, 0.2, 1.5), label: 't_r = 0,2 s, a = 1,5 m/s²', color: '#38bdf8' }], x0: 0, x1: 4, y0: 0, y1: 7, xlabel: 'hız (m/s)', ylabel: 'durma mesafesi (m)', hlines: [{ y: 3, label: 'eşik 3 m' }] }), caption: 'Durma mesafesi hızla karesel büyür; eşiği geçtiği hızdan sonra sensör engeli gördüğünde artık geçtir.' },
    { h: 'Karar döngüsü ve keşif' },
    { steps: ['Burnu gideceğin yöne çevir: sensör yalnızca oraya bakar.', '`onMesafe()` eşikten büyükse kısa bir adım ilerle.', 'Küçükse dur: `mesafeYon(±35)` ile hangi yanın açık olduğuna bak.', 'O yana kay, yeniden ölç; önün açılınca ilerlemeye dön.'] },
    { p: 'Adımlar kısa tutulur: `git()` engelleyici olduğu için drone yoldayken kod sensörü okuyamaz. Çok hedefli keşifte koordinatlar dizilere yazılır (`float hx[] = {…}`) ve `for` döngüsüyle git → bekle → `fotografCek()` sırası her hedefe uygulanır.' },
    { box: 'mistake', text: 'Sensörün hareket yönüne baktığını sanmak: sensör burna bağlıdır. Yana kayarken burun eski yönde kalır. Ayrıca ince teller, dallar ve cam çoğu sensöre görünmez: engel sensörü bir yardımcıdır, garanti değildir.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'ToF (uçuş süresi) sensörü uzaklığı nasıl ölçer? Formülde neden 2’ye bölünür ve bu sensör neden çok hassas bir saat ister?',
      hint: 'Işık 1 m’yi yaklaşık 3,3 ns’de alır.',
      solution: [
        'Sensör kızılötesi bir ışık darbesi gönderir, engelden yansıyan ışığın geri dönüş süresini ölçer.',
        'Işık engele gider ve geri döner: toplam yol 2d’dir. Bu yüzden d = c·t / 2.',
        'Işık çok hızlıdır: 1 m uzaklık için gidiş-dönüş ≈ 6,7 ns, 1 cm fark ≈ 67 ps. Bu yüzden sensör çok hassas zamanlama ve binlerce darbenin ortalamasını kullanır.',
      ],
      answer: 'd = c·t/2: süre gidiş ve dönüşü kapsar; ışık çok hızlı olduğu için nanosaniye-pikosaniye çözünürlük gerekir.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `ToF sensörü ${fmt(EN.tof.t * 1e9, 0)} ns gidiş-dönüş süresi ölçtü. Engel kaç metrededir? (c = 3·10⁸ m/s)`,
      hint: 'd = c·t/2.',
      solution: [
        `d = 3·10⁸ × ${fmt(EN.tof.t * 1e9, 0)}·10⁻⁹ / 2.`,
        `= ${fmt(EN.C * EN.tof.t, 1)} / 2 = ${fmt(EN.tof.d, 1)} m.`,
      ],
      answer: `${fmt(EN.tof.d, 1)} m`,
      verify: [[EN.tof.d, 2.4, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `${fmt(EN.tof2.d, 1)} m uzaktaki bir duvardan dönen darbenin gidiş-dönüş süresi kaç nanosaniyedir?`,
      hint: 't = 2d / c.',
      solution: [
        `t = 2 × ${fmt(EN.tof2.d, 1)} / (3·10⁸) = ${fmt(EN.tof2.t * 1e9, 2)}·10⁻⁹ s.`,
        `≈ ${fmt(EN.tof2.t * 1e9, 1)} ns.`,
      ],
      answer: `≈ ${fmt(EN.tof2.t * 1e9, 1)} ns`,
      verify: [[EN.tof2.t, 1.6667e-8, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone ${EN.s1.v} m/s ile uçuyor; tepki süresi ${fmt(EN.s1.tr, 2)} s, fren yavaşlaması ${fmt(EN.s1.a, 1)} m/s². Engeli gördükten sonra kaç metrede durur? Eşik 3 m ise güvenli mi?`,
      hint: 'd = v·t_r + v²/(2a).',
      solution: [
        `Tepki yolu: ${EN.s1.v} × ${fmt(EN.s1.tr, 2)} = ${fmt(EN.s1.v * EN.s1.tr, 2)} m.`,
        `Fren yolu: ${EN.s1.v}² / (2 × ${fmt(EN.s1.a, 1)}) = ${fmt((EN.s1.v ** 2) / (2 * EN.s1.a), 2)} m.`,
        `Toplam: ${fmt(EN.s1.d, 2)} m > 3 m: güvenli değil, drone engele çarpar.`,
      ],
      answer: `${fmt(EN.s1.d, 2)} m; 3 m eşik yetersiz`,
      verify: [[EN.s1.d, 3.75, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Aynı drone (${EN.s2.v} m/s, t_r = ${fmt(EN.s2.tr, 2)} s) ${EN.s2.th}° yatarak sert fren yaparsa yavaşlaması ve durma mesafesi ne olur?`,
      hint: 'a = g·tan θ.',
      solution: [
        `a = 9,81 × tan ${EN.s2.th}° = ${fmt(EN.s2.a, 2)} m/s².`,
        `Fren yolu: ${EN.s2.v}² / (2 × ${fmt(EN.s2.a, 2)}) = ${fmt((EN.s2.v ** 2) / (2 * EN.s2.a), 2)} m; tepki yolu ${fmt(EN.s2.v * EN.s2.tr, 2)} m.`,
        `Toplam: ${fmt(EN.s2.d, 2)} m. Sert fren mesafeyi yarıdan çok kısaltır ama bu bir üst sınırdır; hesapta yumuşak fren (1,5 m/s²) kullanmak güvenli tarafta kalır.`,
      ],
      answer: `a ≈ ${fmt(EN.s2.a, 2)} m/s², d ≈ ${fmt(EN.s2.d, 2)} m`,
      verify: [[EN.s2.d, 1.734, 0.002]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Durma mesafesi en çok ${EN.vm.d} m olabilir. t_r = ${fmt(EN.vm.tr, 1)} s ve a = ${fmt(EN.vm.a, 1)} m/s² için en yüksek güvenli hız kaç m/s’dir?`,
      hint: 'v²/(2a) + v·t_r − d = 0 ikinci derece denklemini çöz.',
      solution: [
        'Denklem: v² + 2a·t_r·v − 2a·d = 0 → v = a·(−t_r + √(t_r² + 2d/a)).',
        `Kök içi: ${fmt(EN.vm.tr ** 2, 2)} + 2 × ${EN.vm.d} / ${fmt(EN.vm.a, 1)} = ${fmt(EN.vm.tr ** 2 + (2 * EN.vm.d) / EN.vm.a, 4)}; karekök ${fmt(Math.sqrt(EN.vm.tr ** 2 + (2 * EN.vm.d) / EN.vm.a), 4)}.`,
        `v = ${fmt(EN.vm.a, 1)} × (${fmt(Math.sqrt(EN.vm.tr ** 2 + (2 * EN.vm.d) / EN.vm.a), 4)} − ${fmt(EN.vm.tr, 1)}) = ${fmt(EN.vm.v, 2)} m/s.`,
        `Kontrol: ${fmt(EN.vm.v, 2)} × ${fmt(EN.vm.tr, 1)} + ${fmt(EN.vm.v, 2)}² / 3 = ${fmt(stopDist(EN.vm.v, EN.vm.tr, EN.vm.a), 2)} m ✓.`,
      ],
      answer: `≈ ${fmt(EN.vm.v, 2)} m/s`,
      verify: [[stopDist(EN.vm.v, EN.vm.tr, EN.vm.a), EN.vm.d, 0.001], [EN.vm.v, 2.04, 0.003]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `t_r = ${fmt(EN.dbl.tr, 1)} s ve a = ${fmt(EN.dbl.a, 1)} m/s² iken hız ${EN.dbl.v1} m/s’den ${EN.dbl.v2} m/s’ye çıkarsa durma mesafesi kaç katına çıkar? Neden tam 4 kat değildir?`,
      hint: 'İki terimi ayrı ayrı hesapla.',
      solution: [
        `${EN.dbl.v1} m/s: ${fmt(EN.dbl.v1 * EN.dbl.tr, 2)} + ${fmt(EN.dbl.v1 ** 2 / (2 * EN.dbl.a), 3)} = ${fmt(EN.dbl.d1, 3)} m.`,
        `${EN.dbl.v2} m/s: ${fmt(EN.dbl.v2 * EN.dbl.tr, 2)} + ${fmt(EN.dbl.v2 ** 2 / (2 * EN.dbl.a), 3)} = ${fmt(EN.dbl.d2, 3)} m.`,
        `Oran: ${fmt(EN.dbl.d2 / EN.dbl.d1, 2)}. Fren terimi 4 kat, tepki terimi 2 kat büyür; toplam ikisinin arasında, ama hız arttıkça fren terimi baskın olur ve oran 4’e yaklaşır.`,
      ],
      answer: `${fmt(EN.dbl.d1, 2)} m → ${fmt(EN.dbl.d2, 2)} m (≈ ${fmt(EN.dbl.d2 / EN.dbl.d1, 2)} kat)`,
      verify: [[EN.dbl.d2 / EN.dbl.d1, 3.538, 0.002]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Keşif kodunda dört hedef `float hx[4] = {12, 22, 6, -10};` ve `float hy[4] = {-6, 8, 18, 8};` dizilerinde; döngü `for (int i = 0; i < 4; i++) { git(hx[i], hy[i], 8); bekle(600); fotografCek(); }`. (30, −2) noktasına beşinci bir hedef eklemek için nereleri değiştirirsin? Döngü sınırını değiştirmeyi unutursan ne olur?',
      hint: 'Dizi boyu ve döngü sınırı.',
      solution: [
        'İki diziye birer eleman eklenir: `float hx[5] = {12, 22, 6, -10, 30};`, `float hy[5] = {-6, 8, 18, 8, -2};`.',
        'Döngü sınırı 5 yapılır: `for (int i = 0; i < 5; i++)`. git/bekle/fotoğraf satırlarına dokunulmaz.',
        'Sınır 4 kalırsa beşinci hedef hiç ziyaret edilmez (hata vermez, sessizce atlanır).',
        'Dizi boyu 4 kalıp 5 eleman yazılırsa derleyici hata verir; sınır 5 yapılıp dizi 4 kalırsa dizinin dışı okunur ve drone anlamsız bir noktaya gider.',
      ],
      answer: 'Dizilere (30, −2) ekle, boyutları ve döngü sınırını 5 yap; sınır 4 kalırsa 5. hedef atlanır.',
    },
    {
      kind: 'kod', diff: 2,
      q: 'Ormanda kuzeye ilerleyen drone için “ölç, karar ver, hareket et” döngüsünü sözde kodla (atölye komutlarıyla) yaz. Eşik 3 m, adım 1 m, yana kayma 1,5 m olsun. Her satırın gerekçesini ver.',
      hint: 'onMesafe(), mesafeYon(±35), ileri(), git(), don().',
      solution: [
        '`don(-90);` (ya da burnu kuzeye çeviren komut) – sensör burna bağlı, önce gidiş yönüne bakmalı.',
        'Döngü: `while (konumY() < hedefY) {`',
        '`  if (onMesafe() > 3) ileri(1);` – önü açıksa kısa adım: drone yoldayken kod sensöre bakamaz.',
        '`  else { if (mesafeYon(35) > mesafeYon(-35)) git(konumX() + 1.5, konumY(), H); else git(konumX() - 1.5, konumY(), H); }` – kapalıysa daha açık yana kay (burun kuzeyde kaldığı için sağ = doğu).',
        '`  bekle(200); }` – sallanma dursun, ölçüm güvenilir olsun.',
        'Değerlendirme: eşik kontrolü, iki yana bakış, kısa adım, burnun yönü.',
      ],
      answer: 'Burnu kuzeye çevir; önü > 3 m ise 1 m ilerle, değilse mesafeYon(±35) ile açık yana 1,5 m kay; kısa bekleme; tekrarla.',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Drone bir ağaç sırasının önünde durdu: `mesafeYon(35)` 1,0 m, `mesafeYon(-35)` 3,6 m döndürdü. Hangi yana kaymalısın? `onMesafe()` 4 döndürseydi bu ne anlama gelirdi? −1 dönseydi?',
      hint: '+ sağ, − sol; 4 = menzil sonu.',
      solution: [
        'Sağ çapraz (+35°) 1,0 m’de engel görüyor, sol çapraz (−35°) 3,6 m’ye kadar açık: sola kaymalı.',
        '`onMesafe()` = 4: menzil içinde engel yok (sensörün en büyük değeri); ileri gidilebilir ama 4 m’nin ötesi bilinmez.',
        '−1: sensör takılı değil ya da çalışmıyor; bu durumda kod engelden kaçınma kararı veremez, güvenli davranış durmak ya da yükselmektir.',
      ],
      answer: 'Sola kay; 4 = menzilde engel yok; −1 = sensör yok/arızalı.',
    },
    {
      kind: 'yorum', diff: 3,
      q: 'Drone iki ağaç gövdesi arasındaki, kendi gövdesinden biraz geniş bir boşluğu “geçit” sanıp içine dalıyor ve pervaneleri dallara çarpıyor. Tek ışınlı sensörün bu hatasını yorumla ve en az iki düzeltme öner.',
      hint: 'Işın bir çizgidir; drone ise pervaneleriyle bir genişliktir.',
      solution: [
        'Tek ışın yalnızca bir çizgi üzerindeki uzaklığı ölçer: çizgi boşluktan geçerse “açık” görür.',
        'Drone’un pervanelerle birlikte genişliği (ör. 25–30 cm) ve konum hatası (GPS ≈ 1 m) bu boşluğa sığmaz.',
        'Düzeltme 1: ışını “şişir”: birkaç açıyı (ör. 0°, ±10°) ölçüp hepsi açıksa geçit say.',
        'Düzeltme 2: geçit genişliğini iki yan ölçümden hesapla ve drone genişliği + güvenlik payından küçükse reddet.',
        'Düzeltme 3: daha yavaş ilerleyip daha sık ölç; gerçek sistemler çoklu ışın, stereo kamera ya da derinlik haritası kullanır.',
      ],
      answer: 'Tek ışın dar boşluğu açık görür; çoklu açı/şerit kontrolü, genişlik + pay ölçütü ve yavaş ilerleme gerekir.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Sensör menzili ${EN.ds.range} m, tepki süresi ${fmt(EN.ds.tr, 1)} s, fren ${fmt(EN.ds.a, 1)} m/s². Engelin önünde en az ${fmt(EN.ds.pay, 1)} m pay kalsın istiyorsun. Eşik ve hız seç, gerekçelendir.`,
      hint: 'Eşik menzilden küçük olmalı; durma mesafesi ≤ eşik − pay.',
      solution: [
        `Eşik menzilin altında olmalı (4 “engel yok” demek): ${fmt(EN.ds.thr, 1)} m seçilir.`,
        `İzin verilen durma mesafesi: ${fmt(EN.ds.thr, 1)} − ${fmt(EN.ds.pay, 1)} = ${fmt(EN.ds.d, 1)} m.`,
        `En yüksek hız: v = a·(−t_r + √(t_r² + 2d/a)) = ${fmt(EN.ds.a, 1)} × (−${fmt(EN.ds.tr, 1)} + √(${fmt(EN.ds.tr ** 2, 2)} + ${fmt((2 * EN.ds.d) / EN.ds.a, 2)})) = ${fmt(EN.ds.v, 2)} m/s.`,
        `Seçim: ≈ ${fmt(Math.floor(EN.ds.v * 2) / 2, 1)} m/s (biraz altı). Gürültü ve gecikme için ek pay; sık ağaçlıkta daha da yavaş (1,5 m/s) ve kısa adımlar.`,
        'Daha hızlı uçmak istenirse daha uzun menzilli sensör ya da daha kısa tepki süresi (daha sık ölçüm) gerekir.',
      ],
      answer: `Eşik ${fmt(EN.ds.thr, 1)} m, hız ≤ ${fmt(EN.ds.v, 2)} m/s (pratikte ≈ ${fmt(Math.floor(EN.ds.v * 2) / 2, 1)} m/s)`,
      verify: [[stopDist(EN.ds.v, EN.ds.tr, EN.ds.a), EN.ds.d, 0.001]],
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Engel kaçınma kodunda drone neden uzun tek bir `git()` yerine kısa adımlarla ilerler? Adım uzunluğu ile güvenlik arasındaki ilişkiyi açıkla.',
      hint: 'Engelleyici komut süresince kod ne yapamaz?',
      solution: [
        '`git()` engelleyicidir: drone yoldayken kod sensörü okuyamaz, karar veremez.',
        'Adım ne kadar uzunsa drone o kadar “kör” uçar; adım içinde beliren bir engel ancak adım bitince fark edilir.',
        'Kısa adım: daha sık ölçüm, daha erken tepki; bedeli daha yavaş ilerleme (her adımda yavaşlayıp oturma).',
        'Gerçek sistemler bunun yerine engelleyici olmayan komutlar (`yonel()` gibi) ve sürekli ölçüm kullanır.',
      ],
      answer: 'Engelleyici git() sırasında sensör okunmaz; kısa adım = sık ölçüm = daha güvenli ama daha yavaş.',
    },
  ],
};

// ------------------------------------------------------------------ 21.8 Hareketli hedefe hassas iniş
const PL = (() => {
  const dr = { h: 0.25 };
  dr.v = impact(dr.h);
  const lim = { v: 3 };
  lim.h = (lim.v * lim.v) / (2 * G);
  const lag = { v: 1.5, t: 0.6, deck: 1.6 };
  lag.d = lag.v * lag.t;
  lag.half = lag.deck / 2;
  const vel = { x0: 20.0, y0: 5.0, x1: 20.1, y1: 5.08, dt: 0.1, tp: 0.6 };
  vel.vx = (vel.x1 - vel.x0) / vel.dt;
  vel.vy = (vel.y1 - vel.y0) / vel.dt;
  vel.v = hyp(vel.vx, vel.vy);
  vel.px = vel.x1 + vel.vx * vel.tp;
  vel.py = vel.y1 + vel.vy * vel.tp;
  const nz = { e: 0.02, dt1: 0.1, dt2: 0.5, tp: 0.6 };
  nz.v1 = (2 * nz.e) / nz.dt1;
  nz.p1 = nz.v1 * nz.tp;
  nz.v2 = (2 * nz.e) / nz.dt2;
  nz.p2 = nz.v2 * nz.tp;
  const br = { deck: 0.68, over: 0.2 };
  br.alt = br.deck + br.over;
  return { dr, lim, lag, vel, nz, br };
})();

const L_PLATFORM = {
  id: 'l21-platform',
  intro: [
    { h: 'İki aşamalı yaklaşma' },
    { p: 'Hareketli bir araca (ya da küçük bir şarj istasyonuna) inmek için metre düzeyindeki GPS yetmez; güverte yalnızca 1,6 × 1,0 m’dir. Çözüm, yaklaşırken ölçüm kaynağını değiştirmektir: uzaktan aracın GPS konumuyla (`hedefX/Y`, ~1 m) yaklaşılır; aşağı bakan kamera iniş işaretini görünce (`isaretGor()`) işaretin drone’a **göre** konumu (`isaretX/Y`, ~2 cm) kullanılır.' },
    { p: '**Mutlak** ölçüm “haritada neredeyim”, **göreli** ölçüm “hedef benden ne kadar uzakta” sorusunu yanıtlar. Hedef = kendi konum tahminim + göreli fark yazılınca drone’un kendi GPS hatası iki tarafta da bulunur ve sadeleşir.' },
    { table: { head: ['Ölçüm', 'Kaynak', 'Doğruluk', 'Ne zaman'], rows: [['hedefX/Y', 'araçtaki GPS', '~1 m', 'uzaktan yaklaşma'], ['isaretX/Y', 'kamera + işaret', '~2 cm', 'işaret görüş alanındayken'], ['mesafe()', 'alttaki lidar', '~1 cm', 'alttaki yüzeye (güverteye) uzaklık']] } },
    { h: 'Öngörü ve koni kuralı' },
    { formula: 'v = (yeni konum − eski konum) / Δt        hedef = ölçülen konum + v · t_öngörü', where: 'Δt: iki ölçüm arasındaki süre, t_öngörü: drone’un tepki gecikmesini karşılayan süre (örnekte 0,6 s)' },
    { p: 'Hareketli hedefin o anki yerini hedeflersen drone hep gecikme × hız kadar geride kalır. Hedefin hızı iki ölçümden kestirilir ve biraz ilerisi hedeflenir. Alçalma yalnızca işaret ortadayken yapılır (ör. yatay hata < 0,4 m), kaçırılınca yükselinir: **koni kuralı**. Engelleyici `git()` yerine beklemeyen `yonel()` kullanılır ki döngü saniyede on kez yeni hedef gönderebilsin.' },
    { h: 'Ne zaman motor kapatılır?' },
    { formula: 'v = √(2 · g · h)', where: 'h: motorların kapatıldığı yükseklik, v: çarpma hızı (kütleden bağımsız; enerji korunumu m·g·h = ½·m·v²)' },
    { box: 'mistake', text: 'Lidarlı drone’da bırakma kararını “yerden” bir eşikle (irtifa < 0,9 m) vermek: lidar güverteye uzaklığı ölçer, güvertenin üstüne gelince irtifa okuması birden düşer ve drone 0,9 m’den motor kapatıp çarpar. Alttaki yüzeye uzaklıkla karar ver.' },
    { box: 'warn', text: '`motorKapat()` havada çağrılırsa drone taş gibi düşer; gerçek denemelerde çevrede kimse bulunmamalı.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Hassas inişte neden son aşamada GPS yerine aşağı bakan kamera ve işaret kullanılır? “Ortak hata sadeleşir” ifadesini açıkla.',
      hint: 'Mutlak ve göreli ölçüm.',
      solution: [
        'GPS mutlak konum verir ve ~1 m hatalıdır; 1,6 × 1,0 m’lik güverteye inmek için santimetre gerekir.',
        'Kamera işaretin drone’a göre yerini (~2 cm) ölçer: bu göreli bir ölçümdür.',
        'Hedef = konumX() + isaretX() yazılınca hedef, drone’un kendi (hatalı) konum tahmini çerçevesinde ifade edilir. Drone sonra yine aynı tahmine göre uçar.',
        'GPS hatası hem hedef hesabında hem uçuşta aynı yönde bulunduğu için birbirini götürür: drone işarete iner.',
      ],
      answer: 'Kamera göreli konum verir; hedef kendi tahminime göre yazılınca GPS hatası iki tarafta da bulunup sadeleşir.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Drone güvertenin ${fmt(PL.dr.h, 2)} m üstünde motorlarını kapatıyor. Güverteye kaç m/s ile çarpar? (g = 9,81 m/s²)`,
      hint: 'v = √(2gh).',
      solution: [
        `v = √(2 × 9,81 × ${fmt(PL.dr.h, 2)}) = √${fmt(2 * G * PL.dr.h, 3)}.`,
        `≈ ${fmt(PL.dr.v, 2)} m/s.`,
      ],
      answer: `≈ ${fmt(PL.dr.v, 2)} m/s`,
      verify: [[PL.dr.v, 2.2147, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `İniş takımı en çok ${PL.lim.v} m/s’lik dikey çarpmaya dayanıyor. Motorlar en fazla hangi yükseklikte kapatılabilir?`,
      hint: 'h = v² / (2g).',
      solution: [
        `h = ${PL.lim.v}² / (2 × 9,81) = ${PL.lim.v ** 2} / 19,62.`,
        `≈ ${fmt(PL.lim.h, 2)} m. Güvenlik payı için daha alçaktan (ör. 0,2 m) kapatılır.`,
      ],
      answer: `≈ ${fmt(PL.lim.h, 2)} m`,
      verify: [[impact(PL.lim.h), PL.lim.v, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Araç ${fmt(PL.lag.v, 1)} m/s ile gidiyor; drone’un komutlara tepkisi yaklaşık ${fmt(PL.lag.t, 1)} s gecikiyor. Öngörüsüz izlemede drone işaretin ne kadar gerisinde kalır? ${fmt(PL.lag.deck, 1)} m uzunluğundaki güverteye sığar mı?`,
      hint: 'Gecikmenin yol karşılığı v·t.',
      solution: [
        `Geride kalma: ${fmt(PL.lag.v, 1)} × ${fmt(PL.lag.t, 1)} = ${fmt(PL.lag.d, 2)} m.`,
        `Güvertenin yarı uzunluğu: ${fmt(PL.lag.deck, 1)} / 2 = ${fmt(PL.lag.half, 2)} m.`,
        `${fmt(PL.lag.d, 2)} > ${fmt(PL.lag.half, 2)}: drone güvertenin gerisine düşer, işaret kadrajdan çıkar. ${fmt(PL.lag.t, 1)} s’lik öngörü gerekir.`,
      ],
      answer: `${fmt(PL.lag.d, 2)} m geride; güverteye sığmaz`,
      verify: [[PL.lag.d, 0.9, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Aracın konumu ardışık iki döngüde (${fmt(PL.vel.x0, 2)}; ${fmt(PL.vel.y0, 2)}) ve (${fmt(PL.vel.x1, 2)}; ${fmt(PL.vel.y1, 2)}) okundu, arada ${fmt(PL.vel.dt, 1)} s var. Hız bileşenleri ve büyüklüğü nedir? ${fmt(PL.vel.tp, 1)} s sonrası için hangi hedef verilir?`,
      hint: 'v = Δkonum / Δt; hedef = son konum + v·t.',
      solution: [
        `vx = (${fmt(PL.vel.x1, 2)} − ${fmt(PL.vel.x0, 2)}) / ${fmt(PL.vel.dt, 1)} = ${fmt(PL.vel.vx, 2)} m/s; vy = (${fmt(PL.vel.y1, 2)} − ${fmt(PL.vel.y0, 2)}) / ${fmt(PL.vel.dt, 1)} = ${fmt(PL.vel.vy, 2)} m/s.`,
        `|v| = √(${fmt(PL.vel.vx, 2)}² + ${fmt(PL.vel.vy, 2)}²) = ${fmt(PL.vel.v, 2)} m/s.`,
        `Hedef: x = ${fmt(PL.vel.x1, 2)} + ${fmt(PL.vel.vx, 2)} × ${fmt(PL.vel.tp, 1)} = ${fmt(PL.vel.px, 2)}; y = ${fmt(PL.vel.y1, 2)} + ${fmt(PL.vel.vy, 2)} × ${fmt(PL.vel.tp, 1)} = ${fmt(PL.vel.py, 2)}.`,
      ],
      answer: `v ≈ (${fmt(PL.vel.vx, 2)}; ${fmt(PL.vel.vy, 2)}) m/s, |v| ≈ ${fmt(PL.vel.v, 2)} m/s; hedef (${fmt(PL.vel.px, 2)}; ${fmt(PL.vel.py, 2)})`,
      verify: [[PL.vel.v, Math.sqrt(1.64), 0.001], [PL.vel.px, 20.7, 0.001], [PL.vel.py, 5.56, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Konum ölçümünün her biri ±${fmt(PL.nz.e * 100, 0)} cm gürültülü. Hız ${fmt(PL.nz.dt1, 1)} s arayla iki ölçümden hesaplanırsa en kötü durumda hız hatası ne olur ve ${fmt(PL.nz.tp, 1)} s öngörüde hedefi ne kadar kaydırır? Ölçümler ${fmt(PL.nz.dt2, 1)} s arayla alınırsa?`,
      hint: 'En kötü durumda iki hata zıt yönde: 2e / Δt.',
      solution: [
        `En kötü konum farkı hatası: 2 × ${fmt(PL.nz.e, 2)} = ${fmt(2 * PL.nz.e, 2)} m.`,
        `Δt = ${fmt(PL.nz.dt1, 1)} s: hız hatası ${fmt(2 * PL.nz.e, 2)} / ${fmt(PL.nz.dt1, 1)} = ${fmt(PL.nz.v1, 2)} m/s; hedef kayması ${fmt(PL.nz.v1, 2)} × ${fmt(PL.nz.tp, 1)} = ${fmt(PL.nz.p1, 2)} m.`,
        `Δt = ${fmt(PL.nz.dt2, 1)} s: hız hatası ${fmt(PL.nz.v2, 2)} m/s; kayma ${fmt(PL.nz.p2, 3)} m.`,
        'Yorum: kısa aralıklı fark gürültüyü büyütür. Daha uzun taban ya da birkaç ölçümün ortalaması/süzgeci kullanılır; bedeli, aracın hız değişimlerine geç tepki vermektir.',
      ],
      answer: `${fmt(PL.nz.dt1, 1)} s’de ±${fmt(PL.nz.v1, 2)} m/s → ${fmt(PL.nz.p1, 2)} m; ${fmt(PL.nz.dt2, 1)} s’de ±${fmt(PL.nz.v2, 2)} m/s → ${fmt(PL.nz.p2, 3)} m`,
      verify: [[PL.nz.p1, 0.24, 0.001], [PL.nz.p2, 0.048, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Güverte yerden ${fmt(PL.br.deck, 2)} m yüksek. Barometreli (lidarsız) drone güvertenin ${fmt(PL.br.over, 1)} m üstündeyken \`irtifa()\` yaklaşık kaç okur? Lidarlı drone’da \`mesafe()\` kaç okur?`,
      hint: 'İrtifa kalkış noktasına göre, lidar alttaki yüzeye göre.',
      solution: [
        `Barometre kalkış (yer) seviyesine göre ölçer: ${fmt(PL.br.deck, 2)} + ${fmt(PL.br.over, 1)} = ${fmt(PL.br.alt, 2)} m.`,
        `Lidar alttaki yüzeye, yani güverteye uzaklığı ölçer: ${fmt(PL.br.over, 1)} m.`,
        'Bırakma kararı alttaki yüzeye uzaklıkla verilmelidir; barometreli tasarımda güverte yüksekliği koddaki bir taban değişkeninde tutulur.',
      ],
      answer: `irtifa ≈ ${fmt(PL.br.alt, 2)} m; mesafe ≈ ${fmt(PL.br.over, 1)} m`,
      verify: [[PL.br.alt, 0.88, 0.0001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Bir öğrencinin kodu “`if (irtifa() < 0.9) motorKapat();`” ile iniyor. Barometreli drone’da güzel çalıştı, lidarlı drone’da drone güverteye sert çarptı. Sonucu yorumla.',
      hint: 'Lidarlı tasarımda irtifa tahmini neye göre düzeltilir?',
      solution: [
        'Barometreli drone’da irtifa yere göredir: güverte 0,68 m olduğundan 0,9 m irtifa, güvertenin ~0,22 m üstü demektir; güvenli.',
        'Lidarlı drone’da irtifa tahmini lidarla düzeltilir ve güvertenin üstüne gelince alttaki yüzeye uzaklığa yaklaşır: okuma birden düşer.',
        'Koşul güvertenin ~0,9 m üstünde sağlanır; motorlar orada kapanır: v = √(2 × 9,81 × 0,9) ≈ 4,2 m/s ile çarpma.',
        'Doğrusu: lidar varsa (`mesafe() >= 0`) alttaki yüzeye uzaklığa göre (ör. mesafe() < 0,2) karar vermek; yoksa güverte yüksekliğini ekleyen bir taban kullanmak.',
      ],
      answer: 'Lidarlı drone’da irtifa güverteye göre okunur; 0,9 m eşiği güvertenin 0,9 m üstünde motor kapattırır (~4,2 m/s çarpma).',
    },
    {
      kind: 'kod', diff: 2,
      q: 'İniş döngüsü neden `git()` yerine `yonel()` kullanır? Döngü `bekle(100)` ile saniyede on kez dönüyor; `git()` kullanılsaydı ne olurdu?',
      hint: 'Hareketli hedefe “varış”.',
      solution: [
        '`git()` engelleyicidir: drone hedefe varana kadar döner.',
        'Hedef sürekli hareket ettiği için varış koşulu (0,35 m ve 0,6 m/s) sağlanmayabilir; sağlansa da varılan nokta artık hedef değildir.',
        'Bu sürede döngü yeni ölçüm alamaz, hız kestirimi ve öngörü güncellenmez; drone geride kalır ya da işareti kaybeder.',
        '`yonel()` hedefi verir ve hemen döner; döngü her 0,1 s’de yeni ölçümle yeni hedef gönderir (sürekli izleme).',
      ],
      answer: 'git() varana kadar bekler ve hareketli hedefte döngüyü kilitler; yonel() beklemez, hedef saniyede 10 kez güncellenir.',
    },
    {
      kind: 'kavram', diff: 2,
      q: '“Koni kuralı” nedir? Neden işe yarar? Örnek kodun sabit 0,4 m sınırı ile gerçek sistemlerin yükseklikle büyüyen sınırı arasındaki farkı açıkla.',
      hint: 'Kameranın görüş alanı yükseklikle değişir.',
      solution: [
        'Kural: işaret yatayda yeterince ortadaysa alçal, kaçırılmışsa yüksel ve yeniden ortala.',
        'Yüksekte kamera geniş alan görür; işareti kaybetmek zordur. Alçaldıkça görüş alanı daralır; ortalamadan alçalırsan işaret kadrajdan çıkar ve drone kör kalır.',
        'Gerçek sistemlerde izin verilen yatay hata yükseklikle orantılıdır (koninin ağzı yukarıda): yüksekte gevşek, alçakta sıkı.',
        'Örnek kod bunu sadeleştirip her yükseklikte aynı 0,4 m sınırını kullanır (1 m’den fazla kaçırınca yükselir); işe yarar ama yüksekte gereksiz yavaştır.',
      ],
      answer: 'Ortadaysa alçal, kaçırınca yüksel; kamera alanı yükseklikle daraldığı için işaret korunur. Gerçek sınır yükseklikle büyür, örnek kod sabit 0,4 m kullanır.',
    },
    {
      kind: 'yorum', diff: 3,
      q: 'Drone öngörülü izlemeyle aracın üstünde alçalırken araç aniden duruyor. Sonraki bir saniyede ne olur? Bu davranışı nasıl iyileştirirsin?',
      hint: 'Hız kestirimi iki ölçüme dayanır; öngörü 0,6 s.',
      solution: [
        'Araç durduktan sonra ilk bir iki döngüde hız kestirimi hâlâ eski hızı gösterir: hedef aracın 0,6 s × v kadar önüne konur.',
        'Drone aracı geçer; hız kestirimi sıfıra inince hedef aracın üstüne döner ve drone geri gelir. Bu sırada işaret ortadan çıkabilir: koni kuralı alçalmayı durdurur, gerekirse yükseltir.',
        'İyileştirme: alçalırken öngörü süresini kısaltmak, hız kestirimini süzmek (ani değişimleri sınırlamak), işaret kaçırılınca alçalmayı durdurmak ve son santimetrelerde yalnızca göreli işaret ölçümüne güvenmek.',
      ],
      answer: 'Hedef bir an aracın önüne kayar, drone aşar ve geri döner; koni kuralı alçalmayı durdurur. Öngörüyü alçakta kısalt, hızı süz.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Hareket eden bir teslimat aracının tavanına inen drone için bir iniş algoritması tasarla: aşamalar, her aşamanın sensörü, geçiş koşulları, motor kapatma yüksekliği ve güvenlik önlemleri. Sayısal bir gerekçe ver.',
      hint: 'GPS yaklaşma → işaret kilidi → koni ile alçalma → motor kapatma.',
      solution: [
        'Aşama 1 – Yaklaşma: aracın GPS konumuna (hedefX/Y) + öngörü; güvenli yükseklik (ör. 5 m). Geçiş: işaretGor() = 1.',
        'Aşama 2 – Kilitlenme: hedef = konumX() + isaretX() (+ öngörü); yonel() ile 10 Hz güncelleme.',
        'Aşama 3 – Koni ile alçalma: yatay hata < 0,4 m ise 0,2–0,3 m adımla alçal; > 1 m ise yüksel.',
        `Aşama 4 – Motor kapatma: lidar varsa mesafe() ≈ 0,2 m’de. Çarpma hızı √(2 × 9,81 × 0,2) ≈ ${fmt(impact(0.2), 2)} m/s: iniş takımı dayanır. 1 m’den kapatmak ${fmt(impact(1), 2)} m/s olurdu.`,
        'Güvenlik: işaret belirli süre görünmezse yüksel ve yeniden dene; pil düşükse en yakın sabit noktaya in; araç sürücüsüyle iletişim; çevrede kimse olmasın.',
      ],
      answer: 'GPS yaklaşma → işaret kilidi (göreli + öngörü, yonel) → koni ile alçalma → ~0,2 m’de motor kapat (~2 m/s); kayıpta yüksel.',
      verify: [[impact(0.2), 1.98, 0.002]],
    },
  ],
};

// ------------------------------------------------------------------ 21.9 Askılı yük: drone ve sarkaç
const AS = (() => {
  const p4 = { L: 4 };
  p4.T = pendT(p4.L);
  const an = { a: 1.5 };
  an.th = deg(Math.atan(an.a / G));
  const off = { L: 3, a: 1.5 };
  off.th = Math.atan(off.a / G);
  off.x = off.L * Math.sin(off.th);
  const lt = { T: 2 };
  lt.L = G * (lt.T / (2 * Math.PI)) ** 2;
  const sw = { L: 3, amp: 20 };
  sw.h = sw.L * (1 - Math.cos(rad(sw.amp)));
  sw.v = impact(sw.h);
  const tn = { m: 0.4, a: 2 };
  tn.F = tn.m * hyp(G, tn.a);
  tn.F0 = tn.m * G;
  const ds = { th: 5 };
  ds.a = G * Math.tan(rad(ds.th));
  return { p4, an, off, lt, sw, tn, ds };
})();

const L_ASKI = {
  id: 'l21-aski',
  intro: [
    { h: 'İpin ucundaki yük bir sarkaçtır' },
    { p: 'Yük drone’a bir **ip** ile bağlıdır ve ip yalnızca **çeker**, itemez: kalkışta gevşektir, drone yükseldikçe gerilip paketi yerden kaldırır; paket yere değince yeniden gevşer. Havada paket, asılma noktası hareket eden bir **sarkaçtır**. Küçük açılarda periyot yalnızca ip boyuna ve g’ye bağlıdır: ağır yükü geri çeken kuvvet daha büyüktür ama hızlandırılması gereken kütle de aynı oranda büyüktür, kütle sadeleşir.' },
    { formula: 'T = 2π · √(L / g)', where: 'T: bir gidiş-dönüşün süresi (s), L: ip boyu (m), g = 9,81 m/s². 3 m ipte T ≈ 3,47 s; ipi dört kat uzatmak periyodu iki katına çıkarır.' },
    { fig: plot({ series: [{ fn: (L) => pendT(L), label: 'T = 2π√(L/g)', color: '#38bdf8' }], x0: 0, x1: 12, y0: 0, y1: 8, xlabel: 'ip boyu L (m)', ylabel: 'periyot (s)', marks: [{ x: 3, y: pendT(3), label: '3 m → 3,47 s' }] }), caption: 'Periyot ip boyunun kareköküyle artar.' },
    { h: 'İvmelenme ve salınım' },
    { p: 'Drone a ivmesiyle hızlanınca ip düşeyle θ açısı yapar: ipteki kuvvetin dikey bileşeni ağırlığı taşır, yatay bileşeni yükü hızlandırır. Yük asılma noktasının L·sin θ gerisinde kalır. Hızlanma bitince yük bu açıdan geri salınır; hava sürüklemesi dışında onu durduran yoktur ve yük kalkış ağırlığının önemli bir kısmıysa drone’u da sarsar. En alt noktadan geçerken yükün hızı enerji korunumundan bulunur.' },
    { formula: 'tan θ = a / g        h = L·(1 − cos θ₀)        v = √(2·g·h)', where: 'θ: denge açısı, θ₀: salınım genliği, h: uçtaki yükselme, v: en alttaki hız' },
    { h: 'Yumuşak teslimat' },
    { steps: ['Yavaş uç: küçük ivme, küçük salınım.', 'Hedefte salınımın dinmesini sensörle bekle (`salinim()` art arda birkaç ölçüm boyunca birkaç derecenin altında).', 'Adım adım alçal.', 'Paket yere değince (`yukYerde()`) ip gevşer; kısa bekle ve ipi çöz.'] },
    { box: 'mistake', text: 'Sakinliği tek ölçüme ya da sabit bir beklemeye (`bekle(3000)`) bağlamak. Sarkaç her salınımda iki kez düşeyden geçer: o an açı sıfırdır ama hız en büyüktür. “Art arda beş küçük ölçüm” koşulu bu anlık sıfırları gerçek sakinlikten ayırır.' },
    { box: 'warn', text: 'İpin altında ve salınım alanında kimse durmamalı; takılan ip drone’u yere çekebilir, gerçek sistemlerde uzaktan ayrılabilen kanca kullanılır.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Askılı yükün salınım periyodu neden yükün kütlesine bağlı değildir? Paketin kütlesi iki katına çıkarsa neler değişir, neler değişmez?',
      hint: 'Geri çağıran kuvvet ve eylemsizlik aynı oranda büyür.',
      solution: [
        'Yükü dengeye geri çeken kuvvet ağırlığın bileşenidir: m·g·sin θ, yani kütleyle orantılı.',
        'Hızlandırılması gereken kütle de m’dir: ivme = g·sin θ, kütle sadeleşir. Hareket ve periyot (T = 2π√(L/g)) kütleden bağımsızdır.',
        'Kütle iki katına çıkınca: periyot değişmez; ipteki gerilme ve drone’u çeken kuvvet iki katına çıkar, drone daha çok sarsılır, askı gazı ve akım artar.',
      ],
      answer: 'Geri çağıran kuvvet ve eylemsizlik ikisi de m ile orantılı, sadeleşir; ağır yükte periyot aynı, ip kuvveti ve drone’un sarsılması daha büyük.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `İp boyu ${AS.p4.L} m. Küçük açılı salınımın periyodu kaç saniyedir?`,
      hint: 'T = 2π√(L/g).',
      solution: [
        `√(${AS.p4.L} / 9,81) = ${fmt(Math.sqrt(AS.p4.L / G), 4)} s.`,
        `T = 2π × ${fmt(Math.sqrt(AS.p4.L / G), 4)} = ${fmt(AS.p4.T, 2)} s.`,
      ],
      answer: `≈ ${fmt(AS.p4.T, 2)} s`,
      verify: [[AS.p4.T, pendT(3) * Math.sqrt(4 / 3), 0.001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Drone yatayda ${fmt(AS.an.a, 1)} m/s² ile hızlanıyor. İp düşeyle kaç derece açı yapar?`,
      hint: 'tan θ = a/g.',
      solution: [
        `tan θ = ${fmt(AS.an.a, 1)} / 9,81 = ${fmt(AS.an.a / G, 4)}.`,
        `θ = arctan ${fmt(AS.an.a / G, 4)} ≈ ${fmt(AS.an.th, 1)}°. Yük geride kalır.`,
      ],
      answer: `≈ ${fmt(AS.an.th, 1)}°`,
      verify: [[AS.an.th, 8.694, 0.002]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `İp ${AS.off.L} m, drone ${fmt(AS.off.a, 1)} m/s² ile hızlanıyor. Yük asılma noktasının yatayda kaç santimetre gerisinde kalır?`,
      hint: 'Önce açıyı bul, sonra L·sin θ.',
      solution: [
        `θ = arctan(${fmt(AS.off.a, 1)} / 9,81) = ${fmt(deg(AS.off.th), 2)}°.`,
        `sin θ = ${fmt(Math.sin(AS.off.th), 4)} (ya da a/√(a² + g²)).`,
        `Sapma = ${AS.off.L} × ${fmt(Math.sin(AS.off.th), 4)} = ${fmt(AS.off.x, 3)} m ≈ ${fmt(AS.off.x * 100, 0)} cm.`,
      ],
      answer: `≈ ${fmt(AS.off.x * 100, 0)} cm`,
      verify: [[AS.off.x, (AS.off.L * AS.off.a) / hyp(AS.off.a, G), 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Salınım periyodunun ${AS.lt.T} s olması için ip boyu kaç metre olmalıdır? Bu kısa ip neden hem iyi hem kötüdür?`,
      hint: 'L = g·(T / 2π)².',
      solution: [
        `L = 9,81 × (${AS.lt.T} / 2π)² = 9,81 × ${fmt((AS.lt.T / (2 * Math.PI)) ** 2, 4)} = ${fmt(AS.lt.L, 3)} m.`,
        'İyi: kısa ip hızlı salınır, salınım daha çabuk söner ve yük drone’un altında daha az yer kaplar.',
        'Kötü: paket pervanelere yaklaşır, pervane hava akımı paketi iter; iniş sırasında drone yere daha çok yaklaşmak zorundadır.',
      ],
      answer: `≈ ${fmt(AS.lt.L, 2)} m`,
      verify: [[pendT(AS.lt.L), AS.lt.T, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `${AS.sw.L} m ipteki yük ${AS.sw.amp}° genlikle sallanıyor. Yük uçlarda en alt noktaya göre kaç cm yükselir, en alttan geçerken hızı kaç m/s’dir?`,
      given: ['h = L·(1 − cos θ₀)', 'v = √(2gh)'],
      hint: 'Enerji korunumu.',
      solution: [
        `h = ${AS.sw.L} × (1 − cos ${AS.sw.amp}°) = ${AS.sw.L} × ${fmt(1 - Math.cos(rad(AS.sw.amp)), 4)} = ${fmt(AS.sw.h, 3)} m.`,
        `v = √(2 × 9,81 × ${fmt(AS.sw.h, 3)}) = ${fmt(AS.sw.v, 2)} m/s.`,
        'Yük yalnızca ~18 cm yükselip alçalır ama yatayda hızlı yürüme hızıyla gidip gelir: bu hâlde yere konan paket sürüklenir.',
      ],
      answer: `h ≈ ${fmt(AS.sw.h * 100, 1)} cm, v ≈ ${fmt(AS.sw.v, 2)} m/s`,
      verify: [[AS.sw.v, 1.884, 0.002]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `${fmt(AS.tn.m, 1)} kg’lık paket ipte asılı; drone yatayda ${AS.tn.a} m/s² ile hızlanıyor ve ip denge açısında. İpteki gerilme kaç N’dur? Durağan askıdakine göre farkı nedir? Drone’un bunu karşılamak için ne yapması gerekir?`,
      hint: 'Gerilmenin bileşenleri m·g (dikey) ve m·a (yatay).',
      solution: [
        `Dikey bileşen ağırlığı taşır: ${fmt(AS.tn.m, 1)} × 9,81 = ${fmt(AS.tn.F0, 3)} N. Yatay bileşen yükü hızlandırır: ${fmt(AS.tn.m, 1)} × ${AS.tn.a} = ${fmt(AS.tn.m * AS.tn.a, 2)} N.`,
        `Gerilme: √(${fmt(AS.tn.F0, 3)}² + ${fmt(AS.tn.m * AS.tn.a, 2)}²) = ${fmt(AS.tn.F, 3)} N.`,
        `Durağana göre ${fmt(AS.tn.F - AS.tn.F0, 3)} N (%${fmt((AS.tn.F / AS.tn.F0 - 1) * 100, 1)}) fazla ve eğik.`,
        'Drone ipin yatay bileşenini (yükü hızlandıran kuvvet) de taşımak için biraz daha fazla yatmalı ve toplam itkiyi artırmalıdır; ivme bitince bu kuvvet ters yönde drone’u çeker.',
      ],
      answer: `≈ ${fmt(AS.tn.F, 2)} N (durağanda ${fmt(AS.tn.F0, 2)} N)`,
      verify: [[AS.tn.F, AS.tn.m * G / Math.cos(Math.atan(AS.tn.a / G)), 0.001]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Aşağıdaki fonksiyonu açıkla: hangi koşulda döner? Döngü içindeki `else sakin = 0;` satırı silinirse ne olur?',
      given: ['void sakinlesmeyiBekle() {', '  int sakin = 0;', '  while (sakin < 5) {', '    if (salinim() < 5) sakin++;', '    else sakin = 0;', '    bekle(100);', '  }', '}'],
      hint: 'Art arda sayma.',
      solution: [
        'Her 0,1 s’de salınım açısı ölçülür; 5°’den küçükse sayaç artar, değilse sıfırlanır.',
        'Döngü sayaç 5’e ulaşınca, yani açı art arda 5 ölçüm (≈ 0,5 s) boyunca 5°’nin altında kalınca biter.',
        'Bu, sarkacın düşeyden hızla geçtiği anlık “sıfır” ölçümlerini gerçek sakinlikten ayırır.',
        '`else sakin = 0;` silinirse sayaç sıfırlanmaz: dağınık zamanlarda görülen 5 küçük ölçüm (her düşeyden geçiş) yeter, fonksiyon yük hâlâ sallanırken döner.',
      ],
      answer: 'Açı art arda 5 ölçüm (~0,5 s) 5°’nin altındaysa döner; sıfırlama silinirse sallanırken bile erken döner.',
    },
    {
      kind: 'yorum', diff: 2,
      q: '`salinim()` bir an 0 okudu ve kod hemen alçalmaya başladı; paket yere sürüklenerek kondu ve hedeften kaydı. Bu sonucu yorumla.',
      hint: 'Sarkacın en alt noktası.',
      solution: [
        'Sallanan yük her salınımda iki kez düşeyden geçer: o anda açı sıfırdır.',
        'Ama en alt noktada hız en büyüktür (enerji tamamen kinetik).',
        'Tek bir sıfır ölçümüne güvenen kod yükü hareket hâlinde yere indirdi: paket yatay hızla yere değip sürüklendi.',
        'Doğrusu: art arda birkaç küçük açı ölçümü (≈ 0,5 s) beklemek, gerekirse salınımı söndürmek için drone’u yavaşça yükün hızına göre oynatmak.',
      ],
      answer: 'Açı = 0 anı en hızlı an olabilir; tek ölçüm sakinlik göstermez, art arda ölçüm gerekir.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Paket yere değince ip neden gevşer ve `salinim()` 0 olur? İp çözülmeden önce neden yarım saniye kadar beklenir?',
      hint: 'İp yalnızca çeker.',
      solution: [
        'İp yalnızca çekebilir; paket yerdeyken ağırlığını zeminin tepki kuvveti taşır, ipin çekmesine gerek kalmaz ve gerilme sıfıra iner.',
        'Atölye modeli gevşek ipte açı tanımsız olduğundan `salinim()` için 0 döndürür.',
        'Kısa bekleme paketin yerde durulmasını ve ipin tamamen gevşemesini sağlar; gergin ya da sallanan ipte çözülen paket sürüklenir, ip pervanelere savrulabilir.',
      ],
      answer: 'Zemin ağırlığı taşır, ip gevşer; bekleme paketin durulması ve ipin tamamen gevşemesi içindir.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Askılı yükle yumuşak teslimat için hız profili ve görev sırası tasarla. Seyir sırasında ipin düşeyden sapması ${AS.ds.th}°’yi geçmesin. En büyük yatay ivme ne olmalı? Sırayı gerekçelendir.`,
      hint: 'tan θ = a/g.',
      solution: [
        `İvme sınırı: a ≤ g·tan ${AS.ds.th}° = 9,81 × ${fmt(Math.tan(rad(AS.ds.th)), 4)} = ${fmt(AS.ds.a, 2)} m/s².`,
        `Yavaş hızlan ve yavaş fren yap. Uçuş kartının yumuşak yavaşlaması (≈ 1,5 m/s²) bu sınırın üstündedir (ip ≈ ${fmt(deg(Math.atan(1.5 / G)), 1)}° açılır); bu yüzden seyir hızı düşük tutulur (hizAyarla küçük) ki fren kısa sürsün ve uyarılan salınım küçük kalsın; hedefte salınım ayrıca beklenerek söndürülür.`,
        'Hedefin üstünde sakinleşmeyi sensörle bekle (art arda küçük açı).',
        'Adım adım (ör. 0,25 m) alçal, her adımda kısa bekle: ani dikey hareket ipi sarsmaz.',
        'yukYerde() = 1 olunca ~0,5 s bekle, ipi çöz, yüksel ve eve dön.',
        'Güvenlik: salınım alanında kimse olmasın, ip takılmasına karşı ayrılabilir kanca.',
      ],
      answer: `a ≤ ${fmt(AS.ds.a, 2)} m/s²; yavaş seyir → sakinleşmeyi bekle → adım adım alçal → yük yerde, bekle, ipi çöz.`,
      verify: [[deg(Math.atan(AS.ds.a / G)), AS.ds.th, 0.001]],
    },
  ],
};

// ------------------------------------------------------------------ 21.10 Yol planlama: yasak bölgeler ve BFS
const YS = (() => {
  const gc = { a: -20, b: 40, s: 2 };
  gc.n = (gc.b - gc.a) / gc.s + 1;
  gc.N = gc.n * gc.n;
  const W = 23;
  const X0 = -10;
  const cell = (x, y) => ((y - X0) / 2) * W + (x - X0) / 2;
  const c1 = { x: 14, y: 6 };
  c1.col = (c1.x - X0) / 2;
  c1.row = (c1.y - X0) / 2;
  c1.id = cell(c1.x, c1.y);
  const c2 = { id: 250 };
  c2.col = c2.id % W;
  c2.row = Math.floor(c2.id / W);
  c2.x = X0 + 2 * c2.col;
  c2.y = X0 + 2 * c2.row;
  const pz = { x1: 15, x2: 22, y1: 4, y2: 10, px: 23.2, py: 10.9 };
  const inside = (pay) => pz.px >= pz.x1 - pay && pz.px <= pz.x2 + pay && pz.py >= pz.y1 - pay && pz.py <= pz.y2 + pay;
  pz.in15 = inside(1.5);
  pz.in10 = inside(1.0);
  const rt = { pts: [[0, 0], [6, 8], [18, 14]] };
  rt.L = hyp(6, 8) + hyp(12, 6);
  rt.man = 18 + 14;
  rt.gain = (rt.man - rt.L) / rt.man;
  // küçük ızgara BFS (satır 0 üstte)
  const grid = ['....H', '###..', '...#.', 'S#...'];
  const R = grid.length;
  const C = grid[0].length;
  let S = 0;
  let Hh = 0;
  grid.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'S') S = r * C + c; if (ch === 'H') Hh = r * C + c; }));
  const dist = new Array(R * C).fill(-1);
  const q = [S];
  dist[S] = 0;
  while (q.length) {
    const u = q.shift();
    const r = Math.floor(u / C);
    const c = u % C;
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= R || nc >= C || grid[nr][nc] === '#') continue;
      const v = nr * C + nc;
      if (dist[v] < 0) { dist[v] = dist[u] + 1; q.push(v); }
    }
  }
  const bfs = { grid, steps: dist[Hh], manh: Math.abs(Math.floor(Hh / C) - Math.floor(S / C)) + Math.abs((Hh % C) - (S % C)) };
  const mem = { n: 529, intB: 2, ram: 2048 };
  mem.bytes = 2 * mem.n * mem.intB;
  const m1 = { a: -10, b: 34, s: 1 };
  m1.n = (m1.b - m1.a) / m1.s + 1;
  m1.N = m1.n * m1.n;
  const gate = { w: 5, pay: 1.5 };
  gate.eff = gate.w - 2 * gate.pay;
  return { gc, c1, c2, pz, rt, bfs, mem, m1, gate, W };
})();

const L_YASAK = {
  id: 'l21-yasak',
  intro: [
    { h: 'Yasak bölgeler ve ızgara' },
    { p: 'Havaalanı çevresi, hastane, askerî alan ya da kalabalık meydan gibi **uçuşa yasak** bölgelerin üstünden geçmek çözüm değildir: drone yükselerek kurtulamaz, **etrafından dolaşmalıdır**. Bunu planlamanın en basit yolu haritayı **ızgaraya** bölmektir: her 2 m × 2 m hücre ya açık ya kapalıdır. Bir hücre, merkezi bölgenin **pay** kadar genişletilmiş hâlinin içindeyse kapalı sayılır; pay GPS hatasını ve köşelerdeki taşmayı karşılar.' },
    { formula: 'numara = satır × W + sütun        sütun = numara % W        satır = numara / W (tam sayı bölmesi)', where: 'W: bir satırdaki hücre sayısı (görevde 23). Sütun = (x − X0) / aralık, satır = (y − Y0) / aralık; görevde X0 = Y0 = −10 m, aralık 2 m.' },
    { h: 'Genişlik öncelikli arama (BFS)' },
    { p: 'BFS başlangıç hücresinden başlar ve bir **kuyruk** (ilk giren ilk çıkar) kullanır: önce 1 adım uzaktaki komşuları, sonra 2 adım uzaktakileri ziyaret eder; suya atılan taşın halkaları gibi. Her hücre ilk kez görüldüğünde nereden gelindiği `onceki[hücre]` içine yazılır (−1 = henüz görülmedi). Hücreler uzaklık sırasıyla çıktığı için hedefe ilk varış **en az adımlı** yoldur; yol, hedeften `onceki[]` zinciri geriye izlenerek çıkarılır. Dört komşulu ızgarada “en kısa”, en az **adım**lıdır, en az metreli değil.' },
    { table: { head: ['Adım', 'Ne yapar'], rows: [['onceki[] = −1', 'hiçbir hücre ziyaret edilmedi'], ['kuyruğa başlangıcı koy', 'onceki[bas] = bas'], ['kuyruktan al, 4 komşuya bak', 'açık ve görülmemişse onceki[] yaz, kuyruğa ekle'], ['hedef çıkınca dur', 'zinciri hedeften geri izle'], ['kuyruk boşalırsa', 'yol yok']] } },
    { h: 'Görüş hattıyla kısaltma' },
    { p: 'Dört komşulu yol basamaklıdır ve drone her köşede yavaşlar. **Görüş hattı**: bulunduğun noktadan, yolda hedefe en yakın ve arada yasak bölge olmayan hücreye doğrudan git; doğru parçası 0,5 m adımla örneklenip her nokta `yasakMi` ile denenir. Daha büyük haritalarda **A\\*** kuyruğu “gidilen yol + hedefe kuş uçuşu” toplamına göre sıralar.' },
    { box: 'mistake', text: 'Payı sıfır almak (GPS ±1 m drone’u bölgeye sokar) ya da çok büyük almak (dar geçitler kapanır). `onceki[]`’yi −1 ile doldurmayı unutmak ya da kuyruğu küçük tutmak da tipik hatalardır.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Yasak bölge planlamasında drone neden bölgenin üstünden yükselerek geçemez? Haritayı ızgaraya bölmek planlamayı nasıl kolaylaştırır?',
      hint: 'Yasak bölge hava sahasıdır; sonsuz rota ↔ sayılabilir hücre.',
      solution: [
        'Yasak bölge bir engel değil, uçuşa kapalı bir hava sahasıdır: yükseklik ne olursa olsun girilmez (havaalanı, hastane, kalabalık). Bu yüzden etrafından dolaşılır.',
        'Sürekli düzlemde sonsuz sayıda olası rota vardır; ızgara bunu sayılabilir bir bulmacaya çevirir: her hücre açık/kapalı, soru “hangi hücreden hangi komşuya geçeyim” olur.',
        'Her hücreye tek numara verilince harita tek boyutlu dizilerde saklanır ve BFS gibi algoritmalar uygulanabilir.',
      ],
      answer: 'Yasak bölge yükseklikten bağımsız kapalıdır; ızgara sonsuz rotayı açık/kapalı hücreler arasında komşu adımlarına indirger.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Bir ızgara X ve Y’de ${fmt(YS.gc.a, 0)} … ${YS.gc.b} m aralığını ${YS.gc.s} m adımla kaplıyor (iki uç dahil). Her eksende kaç hücre, toplam kaç hücre vardır?`,
      hint: '(uç − baş) / adım + 1.',
      solution: [
        `Her eksende: (${YS.gc.b} − (${fmt(YS.gc.a, 0)})) / ${YS.gc.s} + 1 = ${YS.gc.n}.`,
        `Toplam: ${YS.gc.n} × ${YS.gc.n} = ${YS.gc.N}.`,
      ],
      answer: `${YS.gc.n} × ${YS.gc.n} = ${YS.gc.N} hücre`,
      verify: [[YS.gc.N, 961, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Görev ızgarasında X0 = Y0 = −10 m, aralık 2 m, satırda ${YS.W} hücre. (${YS.c1.x}, ${YS.c1.y}) noktası hangi hücre numarasına düşer?`,
      hint: 'Önce sütun ve satır.',
      solution: [
        `Sütun = (${YS.c1.x} − (−10)) / 2 = ${YS.c1.col}; satır = (${YS.c1.y} − (−10)) / 2 = ${YS.c1.row}.`,
        `Numara = ${YS.c1.row} × ${YS.W} + ${YS.c1.col} = ${YS.c1.id}.`,
      ],
      answer: `${YS.c1.id}`,
      verify: [[YS.c1.id, 196, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Aynı ızgarada ${YS.c2.id} numaralı hücrenin sütunu, satırı ve merkez koordinatları nedir?`,
      hint: 'sütun = n % 23, satır = n / 23 (tam sayı).',
      solution: [
        `Sütun: ${YS.c2.id} % ${YS.W} = ${YS.c2.col} (çünkü ${YS.W} × ${YS.c2.row} = ${YS.W * YS.c2.row}, kalan ${YS.c2.col}).`,
        `Satır: ${YS.c2.id} / ${YS.W} = ${YS.c2.row} (tam sayı bölmesi).`,
        `x = −10 + 2 × ${YS.c2.col} = ${YS.c2.x}; y = −10 + 2 × ${YS.c2.row} = ${YS.c2.y}.`,
      ],
      answer: `sütun ${YS.c2.col}, satır ${YS.c2.row}; (${YS.c2.x}, ${YS.c2.y})`,
      verify: [[YS.c2.row * YS.W + YS.c2.col, YS.c2.id, 0.0001], [YS.c2.x, 30, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir yasak bölge X: ${YS.pz.x1}…${YS.pz.x2} m, Y: ${YS.pz.y1}…${YS.pz.y2} m aralığını kaplıyor. (${fmt(YS.pz.px, 1)}; ${fmt(YS.pz.py, 1)}) noktası pay 1,0 m iken ve pay 1,5 m iken yasak mıdır?`,
      hint: 'Bölgeyi her yönde pay kadar genişlet.',
      solution: [
        `Pay 1,0: X ${YS.pz.x1 - 1}…${YS.pz.x2 + 1}, Y ${YS.pz.y1 - 1}…${YS.pz.y2 + 1}. X = ${fmt(YS.pz.px, 1)} > ${YS.pz.x2 + 1} → ${YS.pz.in10 ? 'yasak' : 'açık'}.`,
        `Pay 1,5: X ${fmt(YS.pz.x1 - 1.5, 1)}…${fmt(YS.pz.x2 + 1.5, 1)}, Y ${fmt(YS.pz.y1 - 1.5, 1)}…${fmt(YS.pz.y2 + 1.5, 1)}. ${fmt(YS.pz.px, 1)} < ${fmt(YS.pz.x2 + 1.5, 1)} ve ${fmt(YS.pz.py, 1)} < ${fmt(YS.pz.y2 + 1.5, 1)} → ${YS.pz.in15 ? 'yasak' : 'açık'}.`,
        'Pay arttıkça bölge şişer, plan kenardan daha uzak geçer.',
      ],
      answer: `Pay 1,0: ${YS.pz.in10 ? 'yasak' : 'açık'}; pay 1,5: ${YS.pz.in15 ? 'yasak' : 'açık'}`,
      verify: [[YS.pz.x2 + 1.5 - YS.pz.px, 0.3, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Bir BFS yolu (0, 0)’dan (18, 14)’e 2 m’lik hücrelerle, yalnızca doğu ve kuzey adımlarıyla gidiyor. Görüş hattıyla (0, 0) → (6, 8) → (18, 14) rotasına kısaltılıyor. İki yolun uzunluğunu ve kazancı hesapla.',
      hint: 'Basamaklı yol = |Δx| + |Δy|.',
      solution: [
        `Basamaklı: 18 + 14 = ${YS.rt.man} m (${YS.rt.man / 2} adım, ${YS.rt.man / 2 + 1} hücre).`,
        `Kısa rota: √(6² + 8²) + √(12² + 6²) = 10 + ${fmt(hyp(12, 6), 2)} = ${fmt(YS.rt.L, 2)} m.`,
        `Kazanç: (${YS.rt.man} − ${fmt(YS.rt.L, 2)}) / ${YS.rt.man} = %${fmt(YS.rt.gain * 100, 1)}.`,
        'Asıl kazanç sürededir: 16 kısa adım yerine 2 uzun ayak, çok daha az yavaşlama.',
      ],
      answer: `${YS.rt.man} m → ${fmt(YS.rt.L, 1)} m (≈ %${fmt(YS.rt.gain * 100, 0)} kısa)`,
      verify: [[YS.rt.L, 23.416, 0.001]],
    },
    {
      kind: 'kod', diff: 3,
      q: 'Aşağıdaki 4 × 5 ızgarada (S başlangıç, H hedef, # kapalı) dört komşulu BFS uygula. Hedefe kaç adımda ulaşılır? Kuş uçuşu (Manhattan) uzaklıkla karşılaştır; hücreler 2 m ise yol kaç metredir?',
      given: YS.bfs.grid.map((r) => [...r].join(' ')),
      hint: 'Her hücreye başlangıca adım uzaklığını yaz; dalga duvarın etrafından dolanır.',
      solution: [
        'S’nin sağı kapalı, yalnızca yukarı açılır: üstündeki hücre 1. İkinci satırın solu duvar olduğundan dalga üçüncü satırda sağa ilerler: 2, 3.',
        'Sağda # olduğu için dalga alt satıra iner ve oradan dolanır: 4, 5, 6; sağ sütundan yukarı çıkar: 7, 8 ve H = 9.',
        `Sonuç: ${YS.bfs.steps} adım; Manhattan uzaklığı ${YS.bfs.manh} adım: duvarlar yolu ${YS.bfs.steps - YS.bfs.manh} adım uzattı.`,
        `Uzunluk: ${YS.bfs.steps} × 2 = ${YS.bfs.steps * 2} m. Yol onceki[] zinciriyle H’den geri izlenir.`,
      ],
      answer: `${YS.bfs.steps} adım (${YS.bfs.steps * 2} m); Manhattan ${YS.bfs.manh}`,
      verify: [[YS.bfs.steps, 9, 0.0001]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Öğrencinin BFS kodu her seferinde “Yol bulunamadı!” yazıyor; kuyruğa yalnızca başlangıç girip hemen boşalıyor. `onceki[]` dizisini −1 ile doldurmayı unuttuğu anlaşılıyor. Bu neden hataya yol açar? Kuyruk dizisi çok küçük tutulsaydı ne olurdu?',
      hint: 'Global int diziler 0 ile başlar.',
      solution: [
        'Kod bir komşuyu ancak `onceki[v] == -1` (görülmemiş) ise kuyruğa ekler.',
        'Dizi −1 ile doldurulmazsa değerler 0 kalır: her hücre “zaten görülmüş” sayılır, hiçbir komşu eklenmez, kuyruk boşalır ve hedefe varılmaz.',
        'Kuyruk çok küçükse arama sürerken eklenen hücreler dizinin dışına yazılır: başka değişkenler bozulur, program çöker ya da anlamsız yol bulur. Kuyruk en az hücre sayısı kadar (529) olmalıdır, çünkü her hücre en çok bir kez girer.',
      ],
      answer: '−1 doldurulmazsa her hücre görülmüş sayılır, arama ilerlemez; küçük kuyruk dizi taşmasına yol açar.',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'BFS’de kuyruk yerine yığın (son giren ilk çıkar) kullanılırsa bulunan yol nasıl değişir? Hedefe hiç yol yoksa iki yöntem de ne yapar?',
      hint: 'Genişlik öncelikli ↔ derinlik öncelikli.',
      solution: [
        'Yığın kullanınca arama derinlemesine (DFS) gider: bir yönde olabildiğince ilerler, takılınca geri döner.',
        'Yol varsa yine bulunur ama hücreler uzaklık sırasıyla ziyaret edilmediğinden en az adımlı olması garanti değildir; çoğu zaman uzun, dolambaçlı bir yol çıkar.',
        'Yol yoksa her hücre en çok bir kez eklenir; açık hücreler bitince kuyruk/yığın boşalır, onceki[hedef] −1 kalır ve “yol yok” denebilir. Döngü sonsuza dek sürmez.',
      ],
      answer: 'Yığınla yol bulunur ama en kısa olması garanti değil; yol yoksa ikisi de tükenip “yol yok” der.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'BFS’nin bulduğu yol neden en az adımlıdır ama en kısa metreli olmak zorunda değildir? Örnek kod bu eksikliği nasıl telafi ediyor?',
      hint: 'Dört komşu, çapraz yok.',
      solution: [
        'BFS hücreleri başlangıca adım uzaklığı sırasıyla ziyaret eder; hedefe ilk varış en az adımlı yoldur (her adımın maliyeti eşit).',
        'Adımlar yalnızca doğu/batı/kuzey/güney: çapraz bir hedefe basamaklı (merdiven) yol çıkar; uzunluğu Manhattan uzaklığıdır, kuş uçuşundan uzundur.',
        'Örnek kod görüş hattı kısaltması yapar: yol üzerindeki noktalara, arada yasak bölge yoksa doğrudan uçar. Basamaklar birkaç düz ayağa iner; örnek görevdeki 50 m’lik basamaklı yol belirgin biçimde kısalır ve köşe sayısı azalır.',
      ],
      answer: 'Eşit maliyetli adımlarda en az adımı bulur; çapraz adım olmadığı için yol basamaklıdır. Görüş hattı kısaltması düz ayaklar çıkarır.',
    },
    {
      kind: 'hesap', diff: 3,
      q: `Görev ızgarası ${YS.mem.n} hücre. Arduino Uno’da int 2 bayttır ve RAM ${bin(YS.mem.ram)} bayttır. Yalnızca \`onceki[]\` ve kuyruk dizisi (ikisi de int, ${YS.mem.n} elemanlı) ne kadar bellek tutar? Hücre aralığı 1 m’ye indirilirse (−10…34 m) hücre sayısı ne olur?`,
      hint: 'Bayt = eleman × 2 × dizi sayısı.',
      solution: [
        `İki dizi: 2 × ${YS.mem.n} × 2 bayt = ${bin(YS.mem.bytes)} bayt > ${bin(YS.mem.ram)} bayt: Uno’ya sığmaz (görev kodunda int 32 bit, bellek sorunu yok).`,
        `1 m aralıkta her eksende (34 − (−10)) / 1 + 1 = ${YS.m1.n} hücre; toplam ${YS.m1.n} × ${YS.m1.n} = ${bin(YS.m1.N)}.`,
        `Hücre sayısı ≈ ${fmt(YS.m1.N / YS.mem.n, 1)} katına çıkar: dar geçitler daha iyi kullanılır ama bellek ve arama süresi aynı oranda artar.`,
      ],
      answer: `${bin(YS.mem.bytes)} bayt (Uno’ya sığmaz); 1 m’de ${bin(YS.m1.N)} hücre`,
      verify: [[YS.mem.bytes, 2116, 0.0001], [YS.m1.N, 2025, 0.0001]],
    },
    {
      kind: 'tasarim', diff: 3,
      q: `İki yasak bölge arasında ${YS.gate.w} m genişliğinde bir geçit var. GPS hatası ±1 m, köşelerde taşma ~0,5 m. Güvenlik payını ve hücre aralığını seç; seçimin geçidi kapatıp kapatmadığını göster ve gerekçelendir.`,
      hint: 'Etkin geçit = genişlik − 2 × pay; hücre merkezi geçitte kalmalı.',
      solution: [
        `Pay ≥ GPS hatası + taşma = 1 + 0,5 = 1,5 m.`,
        `Etkin geçit: ${YS.gate.w} − 2 × ${fmt(YS.gate.pay, 1)} = ${fmt(YS.gate.eff, 1)} m.`,
        `2 m’lik hücrelerde ${fmt(YS.gate.eff, 1)} m’lik açıklığa (hizalamaya göre) çoğu zaman yalnız 1 hücre merkezi düşer ve bu merkez açıklığın kenarına denk gelebilir: sınırdaki hücre kapalı sayılırsa geçit kapanır, yol uzar.`,
        '1 m’lik hücre seçilirse açıklığa en az iki hücre merkezi düşer ve geçit güvenle kullanılır; bedeli 4 kat hücre (bellek, süre).',
        'Alternatif: payı ancak ölçülmüş GPS doğruluğu daha iyiyse (RTK) küçültmek; payı küçültüp güvenliği riske atmamak.',
        'Değerlendirme: payın hata kaynaklarından türetilmesi, etkin geçit hesabı, çözünürlük–bellek dengesi.',
      ],
      answer: `Pay 1,5 m → etkin geçit ${fmt(YS.gate.eff, 1)} m; 2 m hücre geçidi kapatabilir, 1 m hücre güvenli (bedeli 4 kat bellek).`,
      verify: [[YS.gate.eff, 2, 0.0001]],
    },
  ],
};

// ------------------------------------------------------------------ 21.11 Hat izleme: P denetimi ve ileri bakış
const HT = (() => {
  const K = 0.45;
  const r12 = { h: 12 };
  r12.r = K * r12.h;
  const hm = { d: 3 };
  hm.h = hm.d / K;
  const tg = { x: 6.5, y: 4, hatX: -1.5, hatY: 0, a: 90, KP: 1.2, L: 3 };
  tg.hx = tg.x + tg.KP * tg.hatX + tg.L * Math.cos(rad(tg.a));
  tg.hy = tg.y + tg.KP * tg.hatY + tg.L * Math.sin(rad(tg.a));
  tg.d = hyp(tg.hx - tg.x, tg.hy - tg.y);
  const lv = { a: 45, L: 4 };
  lv.x = lv.L * Math.cos(rad(lv.a));
  lv.y = lv.L * Math.sin(rad(lv.a));
  const rm = { d: [0.3, 0.5, 0.2, 0.4, 1.6] };
  rm.mean = rm.d.reduce((s, v) => s + v, 0) / rm.d.length;
  rm.ss = rm.d.reduce((s, v) => s + v * v, 0);
  rm.rms = Math.sqrt(rm.ss / rm.d.length);
  const up = { v: 2, f1: 1, f2: 10 };
  up.d1 = up.v / up.f1;
  up.d2 = up.v / up.f2;
  const rd = { a: 90 };
  rd.cx = Math.cos(rd.a);
  rd.sy = Math.sin(rd.a);
  rd.dir = bearing(rd.sy, rd.cx);
  rd.err = rd.dir - rd.a;
  const ds = { dev: 3, noise: 0.5, tree: 7, margin: 2 };
  ds.hmin = (ds.dev + ds.noise) / K;
  ds.h = Math.max(Math.ceil(ds.hmin), ds.tree + ds.margin);
  ds.r = K * ds.h;
  return { K, r12, hm, tg, lv, rm, up, rd, ds };
})();

const L_HAT = {
  id: 'l21-hat',
  intro: [
    { h: 'Kamera ne görür?' },
    { p: 'Boru, enerji ve demiryolu hatları drone ile izlenirken hattın koordinatları çoğu zaman eksik ya da eskidir; drone hattı **aşağı bakan kamerasıyla** görüp izler. Kameranın görüş açısı sabit olduğu için yerde gördüğü dairenin yarıçapı yükseklikle orantılıdır. Hat bu dairenin dışına çıkarsa kaybolur: yüksek uçmak hattı tutmayı kolaylaştırır ama ayrıntı azalır.' },
    { formula: 'r = h · tan(α / 2) ≈ 0,45 · h', where: 'r: yerde görülen dairenin yarıçapı, h: yükseklik, α: kameranın görüş açısı (burada ≈ 48°)' },
    { h: 'Hedef = düzeltme + ileri bakış' },
    { p: 'Kamera hatta en yakın noktaya vektörü **(hatX, hatY)** ve hattın o noktadaki **yönünü** (derece) verir. Hedef şöyle kurulur: ilk terim drone’u hattın üstüne çeker (**P denetimi**: düzeltme sapmayla orantılı), ikinci terim hat boyunca **L metre ileri** taşır. Yalnız ilk terimle drone hattın üstünde durur, yalnız ikinciyle hattan uzaklaşır. Kara araçlarındaki “saf takip” (pure pursuit) aynı fikirdir.' },
    { formula: 'hedef = konum + KP · (hatX, hatY) + L · (cos a, sin a)', where: 'KP: düzeltme kazancı, L: ileri bakış (m), a: hattın yönü (radyan; derece × π/180). Döngü `yonel()` ile ~10 Hz çalışır.' },
    { table: { head: ['Ayar', 'Etki'], rows: [['L büyük', 'yumuşak ama virajın içinden keser'], ['L küçük', 'virajda hatta yakın ama titrek'], ['hız yüksek', 'virajda dışa açılır, sapma artar'], ['KP büyük', 'hızlı düzeltir; çok büyükse hat üstünde salınır']] } },
    { h: 'Sapmayı ölçmek: RMS' },
    { formula: 'RMS = √(Σ dᵢ² / n)', where: 'dᵢ: her ölçümde hatta uzaklık. Büyük sapmalar karesiyle ağırlık kazanır; RMS hiçbir zaman aritmetik ortalamadan küçük değildir.' },
    { box: 'mistake', text: '`hatYon()` derece verir, `cos()`/`sin()` radyan ister: × PI / 180 unutulursa hedef rastgele bir yöne düşer. İleri bakışı çok kısa (1 m) tutmak da drone’u durdurur ve GPS gürültüsünü büyütür; 2–3 m iyi bir başlangıçtır.' },
    { box: 'warn', text: 'Gerçek enerji hatlarının yakınında teller zor görülür ve yüksek gerilim pusulayı bozabilir: hat denetimi izinli ve güvenlik mesafesiyle yapılır.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Hat izleme hedefindeki “KP·(hatX, hatY)” ve “L·(cos a, sin a)” terimlerinin her biri ne işe yarar? Yalnızca birini kullanırsan ne olur?',
      hint: 'Biri yana, öteki ileri.',
      solution: [
        'KP·(hatX, hatY): drone’u hatta en yakın noktaya doğru çeker; sapmayla orantılı (P denetimi).',
        'L·(cos a, sin a): hat yönünde L metre ileriye taşır; drone’un hat boyunca ilerlemesini sağlar.',
        'Yalnız düzeltme: drone hattın üstüne gelir ve durur (hedef konumla çakışır).',
        'Yalnız ileri bakış (KP = 0): hattın yönünde gider ama yana sapmayı düzeltmez; ilk virajda hattan uzaklaşıp onu kaybeder.',
      ],
      answer: 'Düzeltme hatta çeker, ileri bakış hat boyunca taşır; tek başına biri ya durur ya da hattı kaybeder.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Kamera yerde 0,45·h yarıçaplı daire görüyor. Drone ${HT.r12.h} m’de uçuyorsa hattı görmeye devam etmek için en çok kaç metre yana sapabilir?`,
      hint: 'r = 0,45·h.',
      solution: [
        `r = 0,45 × ${HT.r12.h} = ${fmt(HT.r12.r, 1)} m.`,
        'Hat bu yarıçapın içinde kaldıkça görülür.',
      ],
      answer: `${fmt(HT.r12.r, 1)} m`,
      verify: [[HT.r12.r, 5.4, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Rüzgârlı havada drone’un hattan ${HT.hm.d} m’ye kadar sapabileceğini biliyorsun. Hattı kaybetmemek için en az hangi yükseklikte uçmalısın?`,
      hint: 'h = r / 0,45.',
      solution: [
        `h = ${HT.hm.d} / 0,45 = ${fmt(HT.hm.h, 2)} m.`,
        'Pratikte bunun biraz üstü seçilir (gürültü ve ağaç yüksekliği için).',
      ],
      answer: `≈ ${fmt(HT.hm.h, 1)} m`,
      verify: [[HT.K * HT.hm.h, HT.hm.d, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Hat x = 5 doğrusu boyunca kuzeye gidiyor (yön ${HT.tg.a}°). Drone (${fmt(HT.tg.x, 1)}; ${HT.tg.y}) noktasında. KP = ${fmt(HT.tg.KP, 1)}, ileri bakış ${HT.tg.L} m. Hedef nokta neresidir ve drone’dan kaç metre uzaktadır?`,
      given: [`hatX = ${fmt(HT.tg.hatX, 1)} m, hatY = 0 (hat 1,5 m batıda)`, 'cos 90° = 0, sin 90° = 1'],
      hint: 'Bileşenleri ayrı ayrı topla.',
      solution: [
        `Doğu: ${fmt(HT.tg.x, 1)} + ${fmt(HT.tg.KP, 1)} × (${fmt(HT.tg.hatX, 1)}) + ${HT.tg.L} × 0 = ${fmt(HT.tg.hx, 2)}.`,
        `Kuzey: ${HT.tg.y} + ${fmt(HT.tg.KP, 1)} × 0 + ${HT.tg.L} × 1 = ${fmt(HT.tg.hy, 2)}.`,
        `Uzaklık: √(${fmt(HT.tg.x - HT.tg.hx, 2)}² + ${fmt(HT.tg.hy - HT.tg.y, 2)}²) = ${fmt(HT.tg.d, 2)} m.`,
        'KP > 1 olduğundan hedef hattın 0,3 m öbür yanında: sorun değil, 0,1 s sonra yeni hedef hesaplanır.',
      ],
      answer: `(${fmt(HT.tg.hx, 2)}; ${fmt(HT.tg.hy, 2)}), ≈ ${fmt(HT.tg.d, 2)} m`,
      verify: [[HT.tg.hx, 4.7, 0.001], [HT.tg.d, Math.sqrt(1.8 ** 2 + 9), 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Hat ${HT.lv.a}° yönünde (kuzeydoğu) gidiyor, ileri bakış ${HT.lv.L} m. İleri bakış vektörü L·(cos a, sin a) nedir?`,
      hint: 'cos 45° = sin 45° ≈ 0,707.',
      solution: [
        `Doğu: ${HT.lv.L} × cos ${HT.lv.a}° = ${fmt(HT.lv.x, 3)} m.`,
        `Kuzey: ${HT.lv.L} × sin ${HT.lv.a}° = ${fmt(HT.lv.y, 3)} m.`,
        `Kontrol: √(${fmt(HT.lv.x, 3)}² + ${fmt(HT.lv.y, 3)}²) = ${fmt(hyp(HT.lv.x, HT.lv.y), 2)} = L ✓.`,
      ],
      answer: `(${fmt(HT.lv.x, 2)}; ${fmt(HT.lv.y, 2)}) m`,
      verify: [[HT.lv.x, 2 * Math.SQRT2, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Beş ölçümde drone’un hatta uzaklığı ${HT.rm.d.map((v) => fmt(v, 1)).join('; ')} m. Aritmetik ortalama ve RMS kaçtır? Fark ne anlatır?`,
      hint: 'RMS = √(Σd²/n).',
      solution: [
        `Ortalama: (${HT.rm.d.map((v) => fmt(v, 1)).join(' + ')}) / ${HT.rm.d.length} = ${fmt(HT.rm.mean, 2)} m.`,
        `Kareler toplamı: ${HT.rm.d.map((v) => fmt(v * v, 2)).join(' + ')} = ${fmt(HT.rm.ss, 2)}.`,
        `RMS = √(${fmt(HT.rm.ss, 2)} / ${HT.rm.d.length}) = √${fmt(HT.rm.ss / HT.rm.d.length, 2)} = ${fmt(HT.rm.rms, 2)} m.`,
        'Tek kötü ölçüm (1,6 m) RMS’i ortalamanın belirgin üstüne çıkardı: RMS büyük sapmaları cezalandırır.',
      ],
      answer: `Ortalama ${fmt(HT.rm.mean, 2)} m, RMS ≈ ${fmt(HT.rm.rms, 2)} m`,
      verify: [[HT.rm.rms, 0.7874, 0.001], [HT.rm.mean, 0.6, 0.001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Drone hat boyunca ${HT.up.v} m/s ile gidiyor. Döngü \`bekle(100)\` (${HT.up.f2} Hz) yerine \`bekle(1000)\` (${HT.up.f1} Hz) ile çalışırsa iki güncelleme arasında kaç metre yol alır? Ayrıca açı radyana çevrilmeden \`cos(90)\`, \`sin(90)\` kullanılırsa ileri bakış hangi yöne döner, hata kaç derecedir?`,
      hint: 'Yol = v / f. cos(90 rad), sin(90 rad).',
      solution: [
        `${HT.up.f2} Hz: ${HT.up.v} / ${HT.up.f2} = ${fmt(HT.up.d2, 1)} m; ${HT.up.f1} Hz: ${fmt(HT.up.d1, 1)} m. Seyrek güncellemede virajlar geç fark edilir, sapma büyür.`,
        `90 radyan: cos(90) = ${fmt(HT.rd.cx, 3)}, sin(90) = ${fmt(HT.rd.sy, 3)}.`,
        `Bu vektörün yönü atan2(${fmt(HT.rd.sy, 3)}; ${fmt(HT.rd.cx, 3)}) = ${fmt(HT.rd.dir, 1)}°: istenen 90° yerine ${fmt(HT.rd.err, 1)}° sapma. Başka açılarda hata tamamen rastgeledir.`,
      ],
      answer: `${fmt(HT.up.d1, 1)} m (10 Hz’de ${fmt(HT.up.d2, 1)} m); radyan hatası ileri bakışı ${fmt(HT.rd.dir, 1)}°’ye çevirir (${fmt(HT.rd.err, 1)}° hata)`,
      verify: [[HT.up.d1, 2, 0.0001], [HT.rd.dir, 116.62, 0.002]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Hat izleme döngüsünde öğrenci şu satırı yazmış: `float hx = konumX() + KP * hatX() + ILERI * cos(hatYon());`. Hatayı bul, sonucunu açıkla ve satırı düzelt. Döngü başında `if (!hatGor()) break;` satırı ne işe yarar?',
      hint: 'hatYon() derece döndürür.',
      solution: [
        '`hatYon()` derece verir, `cos()` radyan bekler. 90° yerine 90 radyan hesaplanır: ileri bakış yanlış (pratikte rastgele) bir yöne düşer ve drone hattan uzaklaşır.',
        'Düzeltme: `float a = hatYon() * PI / 180;` sonra `float hx = konumX() + KP * hatX() + ILERI * cos(a);` ve `float hy = konumY() + KP * hatY() + ILERI * sin(a);`.',
        '`if (!hatGor()) break;` hat görünmezse eski/anlamsız verilerle hedef üretmeyi önler; döngüden çıkılır, “Hat kayboldu” yazılıp güvenli davranış (yüksel, bekle, eve dön) seçilebilir.',
      ],
      answer: 'Derece → radyan çevrimi eksik; a = hatYon()·PI/180 kullan. hatGor() kontrolü hat kaybolunca anlamsız hedef üretmeyi önler.',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Deneme uçuşunda KP = 0 yapıldı. Drone düz kısımda hattın biraz yanında gitti, ilk virajda hattı kaybetti. Gözlemi yorumla. KP çok büyük (ör. 5) yapılsaydı ne beklerdin?',
      hint: 'P denetiminin rolü.',
      solution: [
        'KP = 0: yalnız ileri bakış çalışır; drone hat yönünde ilerler ama yana sapmayı hiç düzeltmez. Başlangıçtaki küçük sapma ve rüzgâr kalıcı olarak birikir.',
        'Virajda hat yönü değişir ama drone hattın kendisine çekilmediğinden virajın dışında kalır, hat görüş dairesinden çıkar.',
        'KP çok büyük: küçük sapmaya büyük düzeltme; drone hattın üstünde iki yana salınır, ölçüm gürültüsü (≈ 15 cm) de büyütülür. Uygun KP hızlı ama salınımsız düzeltme verir (örnekte 1,5).',
      ],
      answer: 'KP = 0 yana sapmayı düzeltmez, virajda hat kaybolur; aşırı KP hat üstünde salınım ve gürültü büyümesi yapar.',
    },
    {
      kind: 'yorum', diff: 3,
      q: 'Keskin bir 90° virajda iki ayar denendi: L = 6 m ile drone virajın içinden kestirip RMS’i büyüttü; L = 1 m ile drone virajda hatta yakın kaldı ama düz kısımlarda titredi ve yavaşladı. Bu sonuçları açıkla ve bir uzlaşma öner.',
      hint: 'İleri bakış bir tahmindir; kamera aşağı bakar.',
      solution: [
        'İleri bakış hattın o noktadaki yönünden hesaplanan bir tahmindir; kamera ileriyi görmez.',
        'L büyük: hedef hattın yönünde uzağa konur; virajda gerçek hat döndüğü hâlde hedef eski doğrultuda kalır ya da yeni yön geç gelir; drone köşeyi keser.',
        'L küçük: hedef drone’a çok yakın; drone yavaşlar, GPS ve ölçüm gürültüsü hedefi oynatır, titreme olur.',
        'Uzlaşma: L ≈ 2–3 m ve düşük hız (2 m/s); virajlarda hızı azaltmak; gerekirse L’yi hıza bağlamak (L ≈ v × 1–1,5 s).',
      ],
      answer: 'Büyük L virajı keser, küçük L titrer ve yavaşlar; L ≈ 2–3 m, düşük hız, gerekirse L’yi hızla ölçekle.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Bir boru hattı denetimi için uçuş yüksekliğini seç. Rüzgârda sapma ${HT.ds.dev} m’ye kadar çıkabiliyor, ölçüm gürültüsü ve pay ${fmt(HT.ds.noise, 1)} m, yol boyunca ${HT.ds.tree} m’lik ağaçlar var (en az ${HT.ds.margin} m pay), kamera hattı 2–16 m arasında algılıyor. Seçimini gerekçelendir.`,
      hint: 'Görüş koşulu ve engel koşulu; ikisinin büyüğü.',
      solution: [
        `Görüş: h ≥ (${HT.ds.dev} + ${fmt(HT.ds.noise, 1)}) / 0,45 = ${fmt(HT.ds.hmin, 2)} m.`,
        `Engel: h ≥ ${HT.ds.tree} + ${HT.ds.margin} = ${HT.ds.tree + HT.ds.margin} m.`,
        `İkisinin büyüğü: h = ${HT.ds.h} m (2–16 m aralığında ✓). Bu yükseklikte görüş yarıçapı ${fmt(HT.ds.r, 2)} m.`,
        'Daha yükseğe çıkmak hattı tutmayı kolaylaştırır ama çatlak gibi ayrıntılar kaybolur; bu yüzden gereken en düşük güvenli yükseklik seçilir. Hız 2 m/s, L ≈ 3 m, KP ≈ 1,5 ile başla.',
      ],
      answer: `h ≈ ${HT.ds.h} m (görüş için ≥ ${fmt(HT.ds.hmin, 1)} m, ağaçlar için ≥ ${HT.ds.tree + HT.ds.margin} m)`,
      verify: [[HT.ds.h, 9, 0.0001]],
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Hat izleme puanında sapma neden aritmetik ortalama yerine RMS ile ölçülür? Bütün sapmalar eşitse ikisi arasında fark var mıdır?',
      hint: 'Karesini almak büyükleri büyütür.',
      solution: [
        'RMS her sapmanın karesini alır: büyük sapmalar orantısız ağırlık kazanır. Birkaç kötü viraj RMS’i belirgin büyütür; “genelde iyiydi” savunması geçmez.',
        'Denetimde de kötü virajlar önemlidir: hat orada kaybolabilir, borudaki kusur kaçırılabilir.',
        'Bütün değerler eşitse (ör. hep 1 m) RMS = ortalama. Değerler dağıldıkça RMS ortalamanın üstüne çıkar (RMS ≥ ortalama).',
      ],
      answer: 'RMS büyük sapmaları cezalandırır; değerler eşitse ortalamaya eşittir, dağıldıkça büyür.',
    },
  ],
};

// ------------------------------------------------------------------ 21.12 Kule denetimi: kutupsal koordinat ve yönelim
const KL = (() => {
  const pt = { tx: 8, ty: 12, R: 6, a: 60 };
  pt.x = pt.tx + pt.R * Math.cos(rad(pt.a));
  pt.y = pt.ty + pt.R * Math.sin(rad(pt.a));
  const b1 = { x: 3, y: 9, tx: 8, ty: 12 };
  b1.b = bearing(b1.ty - b1.y, b1.tx - b1.x);
  const b2 = { x: 5, y: 15, tx: 8, ty: 12 };
  b2.raw = deg(Math.atan2(b2.ty - b2.y, b2.tx - b2.x));
  b2.b = bearing(b2.ty - b2.y, b2.tx - b2.x);
  const ch = { R: 8, n: 6 };
  ch.d = ch.R * Math.cos(rad(180 / ch.n));
  ch.L = 2 * ch.R * Math.sin(rad(180 / ch.n));
  const mn = { R: 6, dmin: 5 };
  mn.half = deg(Math.acos(mn.dmin / mn.R));
  mn.nReal = 180 / mn.half;
  mn.n = Math.ceil(mn.nReal);
  const ph = { n: 12, lv: 3 };
  ph.step = 360 / ph.n;
  ph.total = ph.n * ph.lv;
  const sw = { dx: -7, dy: 0 };
  sw.ok = bearing(sw.dy, sw.dx);
  sw.bad = bearing(sw.dx, sw.dy);
  const ds = { R: 7, n: 8, half: 1.5 };
  ds.d = ds.R * Math.cos(rad(180 / ds.n));
  ds.d4 = ds.R * Math.cos(rad(45));
  const vo = { h1: 6, h2: 14, sides: 4 };
  vo.outer = vo.h2 - vo.h1;
  vo.inner = (vo.sides * 2 - 1) * (vo.h2 - vo.h1);
  return { pt, b1, b2, ch, mn, ph, sw, ds, vo };
})();

const L_KULE = {
  id: 'l21-kule',
  intro: [
    { h: 'Merkez çevresinde noktalar' },
    { p: 'Kule, türbin ya da köprü ayağı denetiminde drone yapının çevresinde döner ve her yandan fotoğraf çeker. Bir noktayı “şu kadar doğu, şu kadar kuzey” diye vermek **kartezyen**, “merkezden şu uzaklıkta, şu yönde” diye vermek **kutupsal** anlatımdır. Çember üzerindeki noktalar için kutupsal doğaldır: R sabit kalır, yalnız açı değişir. Açı **doğudan** (0°) başlar, **saat yönünün tersine** artar (90° kuzey); `cos()`/`sin()` radyan ister.' },
    { formula: 'x = TX + R · cos a        y = TY + R · sin a', where: '(TX, TY): kule merkezi, R: çember yarıçapı, a: açı. n eşit nokta için a = k · 360°/n, kodda k·2π/n' },
    { h: 'Konum ayrı, yön ayrı' },
    { p: 'Çok rotorlu drone her yöne kayabilir; burnunun baktığı yön (yaw) ayrı denetlenir. `git()` burnu gidiş yönüne çevirir; fotoğraftan önce kamerayı kuleye çevirmek için `bak(TX, TY)` gerekir. İçeride hedef açı **atan2(dy, dx)** ile bulunur: sıradan arktanjant yalnız dy/dx oranını bilir ve (1, 1) ile (−1, −1)’i ayıramaz; atan2 iki işarete ayrı bakar ve −180°…+180° arasında doğru çeyreği verir (negatifse 360 eklenir). Çember üstünde merkeze bakan drone’un burun yönü her zaman **a + 180°**’dir.' },
    { formula: 'yön = atan2(TY − y, TX − x)        kiriş ortasının merkeze uzaklığı = R · cos(180° / n)', where: 'n: turdaki nokta sayısı. Drone noktalar arasında çemberi değil düz kirişleri uçar.' },
    { table: { head: ['n', 'R = 7 m’de kirişin merkeze en yakın uzaklığı'], rows: [3, 4, 8].map((n) => [String(n), `${fmt(7 * Math.cos(rad(180 / n)), 2)} m`]) } },
    { p: 'İç içe döngüde yavaş değişmesi gereken büyüklük (yükseklik) dışta, hızlı değişen (yan) içte olmalıdır: önce bir yükseklikte bütün yanlar, sonra öteki yükseklik. 2 × 4 = 8 fotoğraf. Fotoğraftan önce kısa bir bekleme, dönüşten sonraki salınımın sönmesini sağlar.' },
    { box: 'mistake', text: '`git()` ile varıp hemen `fotografCek()` demek (kamera gidiş yönüne bakar, kule kadrajda değildir) ve atan2’ye parametreleri ters vermek: sıra **atan2(dy, dx)**’tir.' },
    { box: 'warn', text: 'Gerçek kulelerin gergi telleri ve antenleri ince olup sensörlerce zor görülür: yapıya yakın uçuşta güvenli mesafeyi büyük tut, altında kimse olmasın.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Kartezyen ve kutupsal koordinatları karşılaştır. Kule çevresindeki fotoğraf noktalarını hesaplarken neden kutupsal anlatım daha kullanışlıdır? Atölyedeki açı kuralı saat kadranından nasıl farklıdır?',
      hint: 'Çember üstünde R sabit.',
      solution: [
        'Kartezyen: nokta (x, y) = doğu ve kuzey uzaklıkları. Kutupsal: (R, a) = merkeze uzaklık ve yön.',
        'Çember üzerindeki bütün noktalarda R aynıdır; yalnızca açı değişir. Döngüde a’yı eşit adımlarla artırıp x = TX + R·cos a, y = TY + R·sin a ile kartezyene çevirmek yeterlidir.',
        'Saatte açı tepeden (kuzeyden) başlar ve saat yönünde artar; burada 0° doğudur ve açı saat yönünün tersine artar (90° kuzey).',
      ],
      answer: 'Kutupsal (R, a) çember noktalarını tek bir değişkenle (a) üretir; açı doğudan başlar, saat tersine artar.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Kule (${KL.pt.tx}, ${KL.pt.ty}) noktasında, R = ${KL.pt.R} m. a = ${KL.pt.a}° fotoğraf noktasının koordinatları nedir?`,
      hint: 'cos 60° = 0,5; sin 60° ≈ 0,866.',
      solution: [
        `x = ${KL.pt.tx} + ${KL.pt.R} × cos ${KL.pt.a}° = ${KL.pt.tx} + ${fmt(KL.pt.R * Math.cos(rad(KL.pt.a)), 2)} = ${fmt(KL.pt.x, 2)}.`,
        `y = ${KL.pt.ty} + ${KL.pt.R} × sin ${KL.pt.a}° = ${KL.pt.ty} + ${fmt(KL.pt.R * Math.sin(rad(KL.pt.a)), 3)} = ${fmt(KL.pt.y, 2)}.`,
      ],
      answer: `(${fmt(KL.pt.x, 2)}; ${fmt(KL.pt.y, 2)})`,
      verify: [[KL.pt.x, 11, 0.0001], [KL.pt.y, 12 + 3 * Math.sqrt(3), 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone (${KL.b1.x}, ${KL.b1.y}) noktasında, kule (${KL.b1.tx}, ${KL.b1.ty})’de. Kuleye bakmak için burun açısı kaç derece olmalı? (0° = doğu, 90° = kuzey)`,
      hint: 'atan2(dy, dx).',
      solution: [
        `dx = ${KL.b1.tx} − ${KL.b1.x} = ${KL.b1.tx - KL.b1.x}; dy = ${KL.b1.ty} − ${KL.b1.y} = ${KL.b1.ty - KL.b1.y}.`,
        `atan2(${KL.b1.ty - KL.b1.y}, ${KL.b1.tx - KL.b1.x}) = ${fmt(KL.b1.b, 1)}° (ikisi de pozitif: kuzeydoğu çeyreği).`,
      ],
      answer: `≈ ${fmt(KL.b1.b, 1)}°`,
      verify: [[KL.b1.b, deg(Math.atan(3 / 5)), 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone (${KL.b2.x}, ${KL.b2.y}) noktasında, kule (${KL.b2.tx}, ${KL.b2.ty})’de. atan2 kaç derece döndürür, pusula gibi 0–360 aralığında burun açısı kaçtır? Sıradan arktanjant (dy/dx) ne derdi?`,
      hint: 'dx > 0, dy < 0: güneydoğu.',
      solution: [
        `dx = ${KL.b2.tx - KL.b2.x}, dy = ${fmt(KL.b2.ty - KL.b2.y, 0)}.`,
        `atan2(${fmt(KL.b2.ty - KL.b2.y, 0)}, ${KL.b2.tx - KL.b2.x}) = ${fmt(KL.b2.raw, 0)}°; 360 ekle: ${fmt(KL.b2.b, 0)}° (güneydoğu).`,
        'arctan(dy/dx) = arctan(−1) = −45° de aynı yönü verir; ama drone (11, 9)’da olsaydı dx = −3, dy = 3 yine oran −1 olur ve arctan yine −45° derdi: gerçek yön 135°’dir. atan2 işaretlere ayrı baktığı için doğru çeyreği seçer.',
      ],
      answer: `−45° → ${fmt(KL.b2.b, 0)}°`,
      verify: [[KL.b2.b, 315, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `R = ${KL.ch.R} m çember üzerinde ${KL.ch.n} eşit aralıklı fotoğraf noktası var. Drone noktalar arasında düz uçuyor. Kiriş boyu ve kirişin ortasında kuleye uzaklık nedir?`,
      hint: 'Merkez açı 360°/n; yarısı 180°/n.',
      solution: [
        `Yarım merkez açı: 180° / ${KL.ch.n} = ${fmt(180 / KL.ch.n, 0)}°.`,
        `Kiriş boyu: 2R·sin(${fmt(180 / KL.ch.n, 0)}°) = 2 × ${KL.ch.R} × ${fmt(Math.sin(rad(180 / KL.ch.n)), 3)} = ${fmt(KL.ch.L, 2)} m.`,
        `Ortaya uzaklık: R·cos(${fmt(180 / KL.ch.n, 0)}°) = ${KL.ch.R} × ${fmt(Math.cos(rad(180 / KL.ch.n)), 4)} = ${fmt(KL.ch.d, 2)} m.`,
      ],
      answer: `kiriş ${fmt(KL.ch.L, 2)} m; en yakın ${fmt(KL.ch.d, 2)} m`,
      verify: [[KL.ch.d, 4 * Math.sqrt(3), 0.0001], [KL.ch.L, 8, 0.0001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `R = ${KL.mn.R} m. Drone’un rotası kuleye hiçbir zaman ${KL.mn.dmin} m’den fazla yaklaşmamalı. En az kaç eşit aralıklı nokta gerekir?`,
      hint: 'R·cos(180°/n) ≥ d_min.',
      solution: [
        `cos(180°/n) ≥ ${KL.mn.dmin} / ${KL.mn.R} = ${fmt(KL.mn.dmin / KL.mn.R, 4)}.`,
        `180°/n ≤ arccos(${fmt(KL.mn.dmin / KL.mn.R, 4)}) = ${fmt(KL.mn.half, 2)}°.`,
        `n ≥ 180 / ${fmt(KL.mn.half, 2)} = ${fmt(KL.mn.nReal, 2)} → n = ${KL.mn.n}.`,
        `Kontrol: n = ${KL.mn.n}: ${KL.mn.R} × cos ${fmt(180 / KL.mn.n, 0)}° = ${fmt(KL.mn.R * Math.cos(rad(180 / KL.mn.n)), 2)} m ≥ ${KL.mn.dmin} ✓; n = ${KL.mn.n - 1}: ${fmt(KL.mn.R * Math.cos(rad(180 / (KL.mn.n - 1))), 2)} m ✗.`,
      ],
      answer: `en az ${KL.mn.n} nokta`,
      verify: [[KL.mn.n, 6, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Turda her yükseklikte ${KL.ph.n} fotoğraf, ${KL.ph.lv} ayrı yükseklik isteniyor. Döngüdeki açı adımı kaç derece (ve radyan olarak nasıl yazılır)? Toplam kaç fotoğraf çekilir?`,
      hint: '360° / n.',
      solution: [
        `Adım: 360° / ${KL.ph.n} = ${KL.ph.step}°; radyan olarak k·PI/${KL.ph.n / 2} (k = 0 … ${KL.ph.n - 1}).`,
        `Toplam: ${KL.ph.n} × ${KL.ph.lv} = ${KL.ph.total} fotoğraf (dış döngü yükseklik, iç döngü açı).`,
      ],
      answer: `${KL.ph.step}° (k·PI/6); ${KL.ph.total} fotoğraf`,
      verify: [[KL.ph.total, 36, 0.0001], [KL.ph.step, 30, 0.0001]],
    },
    {
      kind: 'kod', diff: 2,
      q: `Öğrenci bak() fonksiyonunu kendisi yazmış: \`float yon = atan2(TX - x, TY - y) * 180 / PI;\`. Drone (17, 15)’te, kule (10, 15)’te. Doğru açı ne olmalıydı, bu kod kaç derece verir? Hatayı düzelt.`,
      hint: 'atan2(dy, dx) — önce kuzey farkı.',
      solution: [
        `Doğru: dx = −7, dy = 0 → atan2(0, −7) = ${fmt(KL.sw.ok, 0)}° (batı).`,
        `Kod parametreleri ters vermiş: atan2(−7, 0) = −90° → ${fmt(KL.sw.bad, 0)}° (güney). Açı 45° doğrusuna göre yansıdı; drone kuleye değil güneye bakar.`,
        'Düzeltme: `float yon = atan2(TY - y, TX - x) * 180 / PI; if (yon < 0) yon += 360;`',
      ],
      answer: `Doğrusu ${fmt(KL.sw.ok, 0)}°, kod ${fmt(KL.sw.bad, 0)}° verir; atan2(TY − y, TX − x) yaz.`,
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Kule görevi bitti ama sonuç “0/8 geçerli fotoğraf”. Kodda her noktada `git(...)` ve hemen ardından `fotografCek()` var. Sonucu yorumla ve düzelt.',
      hint: 'git() burnu nereye çevirir?',
      solution: [
        '`git()` burnu gidiş yönüne çevirir: doğu noktasından kuzey noktasına giderken burun kuzeybatıya bakar, kule güneyde kalır.',
        'Kamera gövdeye sabit olduğundan fotoğraf kuleyi değil yanındaki boşluğu çeker; kadraj koşulu (±20°) sağlanmaz.',
        'Düzeltme: her noktada `bak(TX, TY); bekle(500); fotografCek();`. Bekleme dönüşten sonraki birkaç derecelik salınımı söndürür.',
      ],
      answer: 'Burun gidiş yönüne baktığı için kule kadrajda değil; bak() + bekle(500) ekle.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Çok rotorlu bir drone’da “gittiği yön” ile “baktığı yön” neden bağımsızdır? Bu bağımsızlık kule denetiminde nasıl kullanılır?',
      hint: 'Yatma ile kayma, yaw ayrı eksen.',
      solution: [
        'Drone yatay hareketi gövdeyi istenen yöne yatırarak elde eder; her yöne (yana, geriye) kayabilir.',
        'Yaw (burun yönü) ayrı bir eksendir ve pervane çiftlerinin tepki torklarıyla ayrıca denetlenir.',
        'Kule denetiminde drone çember üzerinde konumlanırken burnu (kamerayı) sürekli merkeze çevirebilir: konum döngüsü noktayı, yaw döngüsü bakış yönünü (a + 180°) tutar.',
      ],
      answer: 'Hareket yatmayla, burun yönü yaw ile ayrı denetlenir; drone çember üzerinde kayarken kamerayı kuleye çevirir.',
    },
    {
      kind: 'yorum', diff: 3,
      q: `Fotoğraflar ${KL.vo.h1} m ve ${KL.vo.h2} m yükseklikte, dört yandan çekilecek. Bir ekip dış döngüye yanları, iç döngüye yükseklikleri koydu (her yanda önce ${KL.vo.h1}, sonra ${KL.vo.h2} m). Fotoğraflar arası toplam dikey hareketi iki sıralamada karşılaştır ve yorumla.`,
      hint: 'Her yükseklik değişimi 8 m.',
      solution: [
        `Yükseklik dışta: önce dört yan ${KL.vo.h1} m’de, sonra bir kez ${KL.vo.h2} m’ye çıkış: ${KL.vo.outer} m.`,
        `Yan dışta: 8 fotoğraf arasında 7 geçişin hepsinde yükseklik değişir (6→14, 14→6, …): 7 × ${KL.vo.outer} = ${KL.vo.inner} m.`,
        `Dikey hareket ${KL.vo.inner / KL.vo.outer} kat fazla: tırmanma çok pil harcar ve süreyi uzatır.`,
        'Kural: yavaş/pahalı değişen büyüklüğü dış döngüye koy.',
      ],
      answer: `${KL.vo.outer} m’ye karşı ${KL.vo.inner} m: yükseklik dış döngüde olmalı.`,
      verify: [[KL.vo.inner, 56, 0.0001]],
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Yarı genişliği ${fmt(KL.ds.half, 1)} m olan bir kule için iki seviyeli fotoğraf turu tasarla. Fotoğraflar kuleye 5–9 m uzaklıkta geçerli. R ve nokta sayısını seç, kodun iskeletini yaz ve seçimini sayıyla gerekçelendir.`,
      hint: 'R çemberi, R·cos(180°/n) rotanın en yakın noktası.',
      solution: [
        `R = ${KL.ds.R} m: fotoğraf aralığının (5–9 m) ortasında.`,
        `n = 4: kirişler kuleye ${fmt(KL.ds.d4, 2)} m’ye yaklaşır (5 m sınırının hemen altı). n = ${KL.ds.n}: ${KL.ds.R} × cos 22,5° = ${fmt(KL.ds.d, 2)} m; kuleden (${fmt(KL.ds.half, 1)} m) rahat uzak ve fotoğraf sayısı artar.`,
        'İskelet: `for (s = 0; s < 2; s++) for (k = 0; k < 8; k++) { a = k * PI / 4; git(TX + R*cos(a), TY + R*sin(a), seviye[s]); bak(TX, TY); bekle(500); fotografCek(); }`',
        'Yükseklik dış döngüde (az tırmanış); her fotoğraftan önce bak() + bekle(500).',
        'Güvenlik: gergi telleri için R’yi küçültme, rüzgârda payı artır.',
      ],
      answer: `R = ${KL.ds.R} m, n = ${KL.ds.n} (en yakın ${fmt(KL.ds.d, 2)} m); yükseklik dışta, bak + bekle + fotoğraf.`,
      verify: [[KL.ds.d, 6.467, 0.001]],
    },
  ],
};

// ------------------------------------------------------------------ 21.13 Çatı takibi
const CT = (() => {
  const s1 = { alt: 8.6, lid: 3.6, agl: 3 };
  s1.surf = s1.alt - s1.lid;
  s1.tgt = s1.surf + s1.agl;
  s1.diff = s1.alt - s1.tgt;
  const bl = { roofs: [2, 7, 3, 8], agl: 2.5 };
  bl.tgts = bl.roofs.map((r) => r + bl.agl);
  const cl = { r1: 3, r2: 8, agl: 3, v: 1.2 };
  cl.h = cl.r2 - cl.r1;
  cl.t = cl.h / cl.v;
  const dn = { alt: 10, roof: 3, agl: 3 };
  dn.lid = dn.alt - dn.roof;
  dn.down = dn.lid - dn.agl;
  const tr = { d: 1.5, t: 0.1, a: 1.5, v: 2 };
  tr.vmax = vMax(tr.d, tr.t, tr.a);
  tr.dv = stopDist(tr.v, tr.t, tr.a);
  const tl = { agl: 3, th: 15 };
  tl.read = tl.agl / Math.cos(rad(tl.th));
  return { s1, bl, cl, dn, tr, tl };
})();

const L_CATI = {
  id: 'l21-cati',
  intro: [
    { h: 'İki farklı yükseklik' },
    { p: 'Güneş paneli denetimi, ilaçlama ve arazi haritalamada drone altındaki yüzeye **sabit uzaklıkta** kalmalıdır. Burada “yükseklik” iki ayrı anlama gelir. **İrtifa** barometreyle ölçülür ve kalkış noktasına göredir; bina üstünde de değişmez. **Yerden yükseklik (AGL, above ground level)** altındaki yüzeye uzaklıktır; aşağı bakan **lidar** bunu ölçer ve çatıya gelince birden küçülür. İkisinin farkı alttaki yüzeyin yüksekliğidir.' },
    { formula: 'yüzey = irtifa − lidar        hedef irtifa = yüzey + AGL', where: 'irtifa: kalkış noktasına göre (barometre), lidar: alttaki yüzeye uzaklık, AGL: istenen yerden yükseklik (örnekte 3 m). Hesap her döngüde yeniden yapılır.' },
    { table: { head: ['Bölüm', 'Yüzey', 'Hedef irtifa (AGL 3 m)', 'Lidar'], rows: [['Zemin', '0 m', '3 m', '3 m'], ['Bina 1', '2 m', '5 m', '3 m'], ['Bina 2', '7 m', '10 m', '3 m'], ['Bina 3', '3 m', '6 m', '3 m'], ['Bina 4', '8 m', '11 m', '3 m']] } },
    { p: 'Doğru uçan drone’da lidar sabit kalır, irtifa yüzeyle birlikte değişir. Uçuş kartı yere yakınken irtifa tahminini lidarla düzeltir ama lidar barometreyle 1 m’den fazla çelişirse (bina üstü) bu düzeltmeyi bırakır; yoksa çatıya gelince “alçaldım” sanıp tırmanırdı.' },
    { h: 'Lidar yalnız aşağıyı görür' },
    { p: 'Yüksek bir binaya doğru giderken lidar onu ancak üstüne gelince görür: o zaman duvara çarpılmıştır. Yukarı basamak için **ön sensör** (ToF, ~4 m) gerekir: duvar görülünce ilerleme durur, drone duvarın üstü açılana kadar tırmanır; o andaki irtifa + AGL bir **taban** olarak tutulur ve yeni çatıya geçilir. Aşağı basamakta ön sensöre gerek yoktur: lidar büyük bir değer okur, hedef irtifa düşer. Kural: **önce yükseklik, sonra ilerleme**.' },
    { formula: 'durma mesafesi = v · t_döngü + v² / (2a) < tetik mesafesi', where: 'Ön sensörün tetik mesafesi (örnekte 1,5 m) durma mesafesinden büyük olmalı; sensör menzili hızın üst sınırını belirler.' },
    { box: 'mistake', text: 'Yalnız lidarla AGL tutmak (yukarı basamakta duvara çarpar) ve ön sensörü burnu gidiş yönüne çevirmeden kullanmak (sensör burna bağlıdır).' },
    { box: 'warn', text: 'Çatı kenarlarında ani rüzgâr drone’u duvara itebilir ve alçak uçuş altındakiler için risklidir: gerçekte güvenlik payını büyük tut, izin al.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'İrtifa ile yerden yükseklik (AGL) arasındaki fark nedir? Hangisi hangi sensörle ölçülür? Drone 2 m’lik bir çatının üstüne geldiğinde ikisi nasıl değişir?',
      hint: 'Kalkış noktasına göre ↔ alttaki yüzeye göre.',
      solution: [
        'İrtifa kalkış noktasına göre yüksekliktir; barometre (hava basıncı) ile ölçülür.',
        'AGL alttaki yüzeye uzaklıktır; aşağı bakan lidar (ya da sonar) ile ölçülür.',
        'Çatıya gelince irtifa değişmez, lidar (AGL) 2 m birden azalır. Aradaki fark çatının yüksekliğidir: yüzey = irtifa − lidar.',
      ],
      answer: 'İrtifa: kalkışa göre, barometre; AGL: alttaki yüzeye göre, lidar. Çatıda AGL 2 m düşer, irtifa aynı kalır.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `\`irtifa()\` ${fmt(CT.s1.alt, 1)} m, \`mesafe()\` ${fmt(CT.s1.lid, 1)} m okuyor. Altındaki yüzey kaç metre yüksekte? ${CT.s1.agl} m AGL için drone ne yapmalı?`,
      hint: 'yüzey = irtifa − lidar.',
      solution: [
        `Yüzey = ${fmt(CT.s1.alt, 1)} − ${fmt(CT.s1.lid, 1)} = ${fmt(CT.s1.surf, 1)} m.`,
        `Hedef irtifa = ${fmt(CT.s1.surf, 1)} + ${CT.s1.agl} = ${fmt(CT.s1.tgt, 1)} m.`,
        `Fark: ${fmt(CT.s1.alt, 1)} − ${fmt(CT.s1.tgt, 1)} = ${fmt(CT.s1.diff, 1)} m fazla: ${fmt(CT.s1.diff, 1)} m alçalmalı (lidar ${fmt(CT.s1.lid, 1)} → ${CT.s1.agl} m).`,
      ],
      answer: `Yüzey ${fmt(CT.s1.surf, 1)} m; ${fmt(CT.s1.diff, 1)} m alçalmalı`,
      verify: [[CT.s1.diff, CT.s1.lid - CT.s1.agl, 0.001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Çatı yükseklikleri sırayla ${CT.bl.roofs.join(', ')} m. AGL ${fmt(CT.bl.agl, 1)} m olacaksa her bina üstünde hedef irtifa nedir? Lidar her birinde ne okumalı?`,
      hint: 'hedef = yüzey + AGL.',
      solution: [
        ...CT.bl.roofs.map((r, i) => `Bina ${i + 1}: ${r} + ${fmt(CT.bl.agl, 1)} = ${fmt(CT.bl.tgts[i], 1)} m.`),
        `Lidar hepsinde ${fmt(CT.bl.agl, 1)} m okumalı: değişen irtifadır.`,
      ],
      answer: `${CT.bl.tgts.map((t) => fmt(t, 1)).join(' / ')} m; lidar hep ${fmt(CT.bl.agl, 1)} m`,
      verify: [[CT.bl.tgts.reduce((s, v) => s + v, 0), 30, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone ${CT.cl.r1} m’lik çatının üstünde ${CT.cl.agl} m AGL ile uçuyor; önünde ${CT.cl.r2} m’lik bina var. Yeni çatıda da ${CT.cl.agl} m AGL için kaç metre tırmanmalı? Tırmanma hızı ${fmt(CT.cl.v, 1)} m/s ise kaç saniye duvarın önünde bekler?`,
      hint: 'Tırmanış = çatıların farkı.',
      solution: [
        `Şimdiki irtifa: ${CT.cl.r1} + ${CT.cl.agl} = ${CT.cl.r1 + CT.cl.agl} m; hedef: ${CT.cl.r2} + ${CT.cl.agl} = ${CT.cl.r2 + CT.cl.agl} m.`,
        `Tırmanış: ${CT.cl.h} m.`,
        `Süre: ${CT.cl.h} / ${fmt(CT.cl.v, 1)} = ${fmt(CT.cl.t, 1)} s. Bu sürede ilerlemezse duvara çarpmaz ve AGL bandını kenarda kısa tutar.`,
      ],
      answer: `${CT.cl.h} m, ≈ ${fmt(CT.cl.t, 1)} s`,
      verify: [[CT.cl.t, 25 / 6, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone ${CT.dn.alt} m irtifada 7 m’lik binanın üstünden ${CT.dn.roof} m’lik binaya geçti ve irtifasını değiştirmedi. Lidar ne okur? 1,5–4,5 m AGL bandında mıdır? Ne kadar alçalmalı?`,
      hint: 'lidar = irtifa − yüzey.',
      solution: [
        `Lidar = ${CT.dn.alt} − ${CT.dn.roof} = ${CT.dn.lid} m.`,
        `Bandın (1,5–4,5 m) dışında.`,
        `Hedef ${CT.dn.roof} + ${CT.dn.agl} = ${CT.dn.roof + CT.dn.agl} m irtifa: ${CT.dn.down} m alçalmalı. Aşağı basamakta ön sensöre gerek yoktur; lidar okuması hedefi kendisi düşürür.`,
      ],
      answer: `${CT.dn.lid} m (bant dışı); ${CT.dn.down} m alçalmalı`,
      verify: [[CT.dn.down, 4, 0.0001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Kod duvarı ${fmt(CT.tr.d, 1)} m’de fark ediyor; döngü ${fmt(CT.tr.t, 1)} s’de bir çalışıyor, drone ${fmt(CT.tr.a, 1)} m/s² ile yavaşlıyor. ${CT.tr.v} m/s’de durma mesafesi nedir, güvenli mi? En yüksek güvenli hız kaçtır?`,
      hint: 'd = v·t + v²/(2a); hız için ikinci derece denklem.',
      solution: [
        `${CT.tr.v} m/s: ${fmt(CT.tr.v * CT.tr.t, 2)} + ${CT.tr.v}² / 3 = ${fmt(CT.tr.dv, 2)} m > ${fmt(CT.tr.d, 1)} m: güvenli değil, duvara değer.`,
        `v_maks = a·(−t + √(t² + 2d/a)) = ${fmt(CT.tr.a, 1)} × (−${fmt(CT.tr.t, 1)} + √(${fmt(CT.tr.t ** 2, 2)} + ${fmt((2 * CT.tr.d) / CT.tr.a, 2)})) = ${fmt(CT.tr.vmax, 2)} m/s.`,
        'Daha hızlı uçmak için tetik mesafesi büyütülmeli (sensör menzili 4 m ile sınırlı) ya da döngü sıklaştırılmalı.',
      ],
      answer: `${fmt(CT.tr.dv, 2)} m (güvensiz); v_maks ≈ ${fmt(CT.tr.vmax, 2)} m/s`,
      verify: [[stopDist(CT.tr.vmax, CT.tr.t, CT.tr.a), CT.tr.d, 0.001], [CT.tr.dv, 1.5333, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone ilerlerken ${CT.tl.th}° öne yatık; alttaki çatıya gerçek dik uzaklık ${CT.tl.agl} m. Gövdeye sabit lidar ışını da ${CT.tl.th}° eğik gidiyor. Lidar kaç okur? Bu hata AGL denetimini nasıl etkiler?`,
      hint: 'Eğik ışın: d / cos θ.',
      solution: [
        `Lidar = ${CT.tl.agl} / cos ${CT.tl.th}° = ${CT.tl.agl} / ${fmt(Math.cos(rad(CT.tl.th)), 4)} = ${fmt(CT.tl.read, 3)} m.`,
        `Hata ${fmt((CT.tl.read - CT.tl.agl) * 100, 0)} cm fazla: drone kendini yüksek sanır ve biraz alçalır.`,
        'Düzeltme: okumayı cos θ ile çarpmak (eğim jiroskoptan bilinir) ya da ölçümü süzmek; küçük eğimlerde hata küçüktür.',
      ],
      answer: `≈ ${fmt(CT.tl.read, 2)} m (≈ ${fmt((CT.tl.read - CT.tl.agl) * 100, 0)} cm fazla)`,
      verify: [[CT.tl.read * Math.cos(rad(CT.tl.th)), CT.tl.agl, 0.0001]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Aşağıdaki satırları açıkla. `max()` neden kullanılmış? `ileri = 0` koşulu neyi sağlar?',
      given: ['float yuzey = irtifa() - mesafe();', 'bool duvar = onMesafe() < 1.5;', 'float h = max(yuzey + AGL, taban);', 'float ileri = ADIM;', 'if (duvar || abs(irtifa() - h) > 1.0) ileri = 0;', 'yonel(0, konumY() + ileri, h);'],
      hint: 'taban duvarı gördükten sonra inilmeyecek yükseklik.',
      solution: [
        '`yuzey`: alttaki yüzeyin yüksekliği. `duvar`: önde 1,5 m’den yakın engel var mı.',
        '`h = max(yuzey + AGL, taban)`: normalde hedef yüzey + AGL’dir; ama duvar görüldükten sonra drone hâlâ alçak çatının üstündeyken yüzey + AGL düşük kalır. `taban` (duvar aşılırken belirlenen yükseklik) drone’un bu yükseklikten aşağı inmesini engeller.',
        '`ileri = 0`: önde duvar varsa ya da yükseklik hatası 1 m’den büyükse ilerleme durur: “önce yükseklik, sonra ilerleme”. Böylece drone tırmanırken duvara yaklaşmaz ve AGL bandının dışında yol almaz.',
        '`yonel(...)`: engelleyici olmayan hedef; döngü her turda yeniden ölçer.',
      ],
      answer: 'max, duvar aşılırken drone’un tabanın altına inmesini önler; ileri = 0 önce yüksekliği düzeltir, sonra ilerletir.',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Kodda `taban` değişkeni hiç kullanılmasaydı (h = yuzey + AGL), drone 2 m’lik çatıdan 7 m’lik binaya geçerken duvarın üstü açıldığı anda ne olurdu? Yorumla.',
      hint: 'O anda lidar hâlâ alçak çatıyı görür.',
      solution: [
        'Drone duvarın önünde tırmanır; duvarın üstü açılınca ön sensör “duvar yok” der.',
        'Ama drone hâlâ 2 m’lik çatının üstündedir: lidar alçak çatıyı ölçer, yuzey + AGL = 5 m.',
        'Hedef birden 5 m’ye iner: drone alçalmaya başlar ve yeniden duvarla karşı karşıya kalır; ileri–dur–tırman–alçal döngüsüne girer ya da duvarın kenarına sürtünür.',
        'taban, yeni çatının üstüne geçene kadar bu yüksekliği korur.',
      ],
      answer: 'Duvar açılınca hedef alçak çatıya göre hesaplanır, drone alçalıp yine duvara takılır; taban bunu önler.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Neden yalnız lidarla AGL tutmak yukarı basamakta duvara çarpmaya yol açar, aşağı basamakta ise sorun olmaz?',
      hint: 'Lidar nereye bakar?',
      solution: [
        'Lidar yalnızca aşağı bakar: altındaki yüzeyi ölçer.',
        'Yukarı basamakta yüksek bina önde durur; lidar onu ancak drone üstüne gelince görür. Drone o andan önce 5 m irtifada 7 m’lik duvara çarpar.',
        'Aşağı basamakta önde çarpılacak bir duvar yoktur: çatı bitince lidar büyük bir değer okur, hedef irtifa düşer, drone alçalır.',
        'Yukarı basamak için ileriye bakan bir sensör (ToF) gerekir.',
      ],
      answer: 'Lidar yalnız aşağıyı görür: yükselen basamağı ancak üstüne gelince fark eder; alçalan basamakta önde engel yoktur.',
    },
    {
      kind: 'yorum', diff: 3,
      q: 'Uçuş kartı yere yakınken irtifa tahminini lidarla düzeltir, ama lidar barometreyle 1 m’den fazla çeliştiğinde bu düzeltmeyi bırakır. Bu kural olmasaydı drone 7 m’lik çatıya gelince ne yapardı? Kuralı yorumla.',
      hint: 'Lidar çatıda birden 7 m kısa okur.',
      solution: [
        'Çatıya gelince lidar birden 7 m kısa okur. Kart bunu irtifa düzeltmesi olarak kullansaydı “7 m alçaldım” sanırdı.',
        'İrtifa tahmini düşünce yükseklik döngüsü tırmanmaya geçer: drone gereksiz yere yükselir, AGL bandından çıkar; çatıdan inince tersini yaşar.',
        'Kural, iki sensör büyük ölçüde çelişince bunun ölçüm hatası değil yüzey değişimi olduğunu kabul eder ve barometreye güvenir. Yüzey bilgisi görev kodunda (yuzey = irtifa − lidar) kullanılır.',
      ],
      answer: 'Kural olmasa çatıda irtifa tahmini 7 m düşer ve drone tırmanırdı; çelişki yüzey değişimi sayılıp lidar düzeltmesi bırakılır.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Farklı yükseklikte düz çatılı binalar boyunca 3 m AGL ile uçan bir drone için denetim algoritması tasarla. Durumları (zemin/çatı, duvar önü, tırmanış, yeni çatı, aşağı basamak), sensörleri ve geçiş koşullarını tanımla; hız seçimini gerekçelendir.',
      hint: 'Ön sensör + lidar + barometre; taban; önce yükseklik.',
      solution: [
        'Hazırlık: kalkış, burnu gidiş yönüne çevir (ön sensör burna bağlı).',
        'Durum İZLE: h = yüzey + AGL (yüzey = irtifa − lidar); yükseklik hatası < 1 m ise kısa adımla ilerle.',
        'Geçiş → DUVAR: onMesafe() < tetik (1,5 m). İlerleme durur, taban = irtifa yükselmeye devam ederken güncellenir; duvarın üstü açılınca taban = irtifa + AGL.',
        'Geçiş → YENİ ÇATI: lidar yeni çatıyı ölçüp yüzey + AGL ≥ taban olunca taban bırakılır, İZLE’ye dönülür.',
        'Aşağı basamak: lidar büyük okur, hedef düşer; yükseklik hatası > 1 m olduğundan önce alçal, sonra ilerle.',
        `Hız: durma mesafesi < tetik: 0,1 s döngü ve 1,5 m/s² ile v ≤ ${fmt(CT.tr.vmax, 2)} m/s; pay için ≈ 1,5 m/s seçilir.`,
        'Güvenlik: sensör −1 dönerse dur ve yüksel; kenar rüzgârı için pay.',
      ],
      answer: `İZLE (yüzey + AGL) → DUVAR (dur, tırman, taban) → YENİ ÇATI (tabanı bırak); aşağı basamakta önce alçal; hız ≈ 1,5 m/s (≤ ${fmt(CT.tr.vmax, 2)} m/s).`,
    },
  ],
};

// ------------------------------------------------------------------ 21.14 Rüzgârda hava ikmali
const IK = (() => {
  const VD = 4;
  const tEff = (h, vd = VD) => h / vd - 0.3;
  const d1 = { h: 18, w: 3 };
  d1.t = tEff(d1.h);
  d1.d = d1.w * d1.t;
  const d2 = { h: 10, w: 4 };
  d2.t = d2.h / VD;
  d2.d = d2.w * d2.t;
  const bp = { tx: 10, ty: 25, wx: -1.5, wy: 2.5, h: 16 };
  bp.t = tEff(bp.h);
  bp.bx = bp.tx - bp.wx * bp.t;
  bp.by = bp.ty - bp.wy * bp.t;
  bp.shift = hyp(bp.bx - bp.tx, bp.by - bp.ty);
  const av = { e: 0.8, t: 3.2, n1: 10, n2: 40 };
  av.one = av.e * av.t;
  av.r1 = av.one / Math.sqrt(av.n1);
  av.r2 = av.one / Math.sqrt(av.n2);
  const mv = { v: 4, tau: 0.6 };
  mv.d = mv.v * mv.tau;
  const lt = { m: 1, cd: 1.5, A: 0.8 };
  lt.v = Math.sqrt((2 * lt.m * G) / (RHO * lt.cd * lt.A));
  const hv = { h: 14, w: 4 };
  hv.v2 = VD * Math.SQRT2;
  hv.t1 = tEff(hv.h);
  hv.t2 = tEff(hv.h, hv.v2);
  hv.d1 = hv.w * hv.t1;
  hv.d2 = hv.w * hv.t2;
  const nw = { w: 3, h: 14 };
  nw.wy = -nw.w;
  nw.t = tEff(nw.h);
  nw.dy = -nw.wy * nw.t;
  return { VD, d1, d2, bp, av, mv, lt, hv, nw };
})();

const L_IKMAL = {
  id: 'l21-ikmal',
  intro: [
    { h: 'Paraşütlü paket nereye düşer?' },
    { p: 'İnecek yer olmayan bir afet bölgesine ikmal paraşütle bırakılır; bırakılan paket artık kimsenin kontrolünde değildir, bütün hesap **önceden** yapılır. Paraşütün hava direnci hızın karesiyle büyür: paket hızlandıkça direnç artar ve ağırlığa eşitlenince hız sabitlenir (**limit hız**, burada ≈ 4 m/s). Yatayda da hava paketi iter; paket kısa sürede (≈ 0,6 s) rüzgârın hızına yetişir ve havayla birlikte taşınır.' },
    { formula: 't ≈ h / 4 − 0,3        sürüklenme ≈ rüzgâr × t', where: 'h: bırakma yüksekliği (m), 4 m/s: iniş hızı, h/4: düşüş süresi, 0,3 s: paketin rüzgâra yetişme gecikmesinin etkin payı, t: etkin sürüklenme süresi. Kaba hesapta t = h/4 de alınır (birkaç metre fazla çıkar).' },
    { formula: 'bx = hedefX − rüzgârX · t        by = hedefY − rüzgârY · t', where: 'rüzgârX/Y: anemometrenin verdiği, havanın **gittiği** yönde bileşenler (m/s). Bırakma noktası hedeften rüzgârın geldiği yöne kaydırılır.' },
    { fig: plot({ series: [2, 4, 6].map((w, k) => ({ fn: (h) => w * Math.max(0, h / 4 - 0.3), label: `rüzgâr ${w} m/s`, color: ['#38bdf8', '#f59e0b', '#22c55e'][k] })), x0: 0, x1: 24, y0: 0, y1: 36, xlabel: 'bırakma yüksekliği (m)', ylabel: 'sürüklenme (m)' }), caption: 'Sürüklenme yükseklik ve rüzgârla doğru orantılı büyür.' },
    { h: 'Rüzgârı ölçmek ve bırakmak' },
    { p: 'Rüzgâr bir vektördür. Hava raporları rüzgârın **geldiği** yönü söyler (“kuzeyden esiyor”), anemometre ise havanın **gittiği** yönü verir: ruzgarY() = −2 hava güneye gidiyor demektir. Anlık değer hamlelerle oynar; n bağımsız ölçümün ortalaması rastgele hatayı √n kat küçültür (art arda ölçümler birbirine benzediği için gerçek kazanç biraz daha azdır). Paketin ilk yatay hızı drone’un hızıdır: bırakmadan önce durulur.' },
    { table: { head: ['Etken', 'Etkisi'], rows: [['Daha yüksekten bırakmak', 't uzar: sürüklenme ve belirsizlik büyür'], ['Daha güçlü rüzgâr', 'sürüklenme rüzgârla orantılı'], ['Drone hareket hâlinde', 'paket drone’un hızıyla başlar: ek kayma'], ['Hamle (türbülans)', 'ölçüm oynar: birkaç saniye ortala']] } },
    { box: 'mistake', text: 'Tam hedefin üstünden bırakmak (14 m’den, 4 m/s rüzgârda paket ~13 m öteye düşer), işaretleri kafada çevirmek (eksi işaretini formülde bırak) ve bırakma noktasına varır varmaz, drone durmadan `yukBirak()` demek.' },
    { box: 'warn', text: 'Paraşütlü bir kilogram bile 4 m/s ile insana çarparsa yaralar: atışlar boşaltılmış, işaretli alana ve izinle yapılır.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Paraşütlü paket neden sabit bir hızla iner (limit hız)? Yatayda neden rüzgârla birlikte taşınır?',
      hint: 'Direnç hızın karesiyle büyür.',
      solution: [
        'Paket düşerken ağırlık aşağı, hava direnci yukarı etki eder. Direnç hızın karesiyle büyür.',
        'Hız arttıkça direnç ağırlığa eşitlenir; net kuvvet sıfır olur ve hız artık değişmez: limit hız (burada ≈ 4 m/s).',
        'Yatayda da paket ile hava arasındaki hız farkı bir sürükleme kuvveti doğurur; fark sıfırlanana kadar paket hızlanır. Kısa sürede (≈ 0,6 s) rüzgâr hızına ulaşır ve havayla birlikte taşınır.',
      ],
      answer: 'Direnç ağırlığa eşitlenince hız sabitlenir; yatayda sürükleme, paketi rüzgâr hızına getirir.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Paket ${IK.d1.h} m’den bırakılıyor, rüzgâr ${IK.d1.w} m/s. Düzeltmeli formülle etkin sürüklenme süresi ve sürüklenme ne kadar?`,
      hint: 't = h/4 − 0,3.',
      solution: [
        `t = ${IK.d1.h} / 4 − 0,3 = ${fmt(IK.d1.t, 1)} s.`,
        `Sürüklenme = ${IK.d1.w} × ${fmt(IK.d1.t, 1)} = ${fmt(IK.d1.d, 1)} m.`,
      ],
      answer: `${fmt(IK.d1.t, 1)} s, ${fmt(IK.d1.d, 1)} m`,
      verify: [[IK.d1.d, 12.6, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Kaba hesapla (t = h/4) ${IK.d2.h} m’den, ${IK.d2.w} m/s rüzgârda bırakılan paket ne kadar sürüklenir? Düzeltmeli formülden farkı ne kadardır?`,
      hint: 'İki t’yi karşılaştır.',
      solution: [
        `Kaba: t = ${IK.d2.h} / 4 = ${fmt(IK.d2.t, 1)} s; sürüklenme ${IK.d2.w} × ${fmt(IK.d2.t, 1)} = ${fmt(IK.d2.d, 1)} m.`,
        `Düzeltmeli: t = ${fmt(IK.d2.t - 0.3, 1)} s; ${fmt(IK.d2.w * (IK.d2.t - 0.3), 1)} m. Fark ${fmt(IK.d2.w * 0.3, 1)} m.`,
      ],
      answer: `${fmt(IK.d2.d, 1)} m (düzeltmeli ${fmt(IK.d2.w * (IK.d2.t - 0.3), 1)} m)`,
      verify: [[IK.d2.d, 10, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Hedef (${IK.bp.tx}, ${IK.bp.ty}). Ortalama rüzgâr ruzgarX = ${fmt(IK.bp.wx, 1)}, ruzgarY = ${fmt(IK.bp.wy, 1)} m/s. Paket ${IK.bp.h} m’den bırakılacak. Drone hangi noktada durmalı? Hedeften toplam kaç metre kaydırılır?`,
      given: ['bx = hedefX − rüzgârX · t', 'by = hedefY − rüzgârY · t', 't = h/4 − 0,3'],
      hint: 'İşaretleri formülde bırak.',
      solution: [
        `t = ${IK.bp.h} / 4 − 0,3 = ${fmt(IK.bp.t, 1)} s.`,
        `bx = ${IK.bp.tx} − (${fmt(IK.bp.wx, 1)}) × ${fmt(IK.bp.t, 1)} = ${IK.bp.tx} + ${fmt(-IK.bp.wx * IK.bp.t, 2)} = ${fmt(IK.bp.bx, 2)}.`,
        `by = ${IK.bp.ty} − ${fmt(IK.bp.wy, 1)} × ${fmt(IK.bp.t, 1)} = ${IK.bp.ty} − ${fmt(IK.bp.wy * IK.bp.t, 2)} = ${fmt(IK.bp.by, 2)}.`,
        `Kaydırma: √(${fmt(IK.bp.bx - IK.bp.tx, 2)}² + ${fmt(IK.bp.by - IK.bp.ty, 2)}²) = ${fmt(IK.bp.shift, 2)} m. Rüzgâr batıya ve kuzeye gidiyor; drone hedefin doğusunda ve güneyinde durur.`,
      ],
      answer: `(${fmt(IK.bp.bx, 2)}; ${fmt(IK.bp.by, 2)}), ≈ ${fmt(IK.bp.shift, 1)} m kaydırma`,
      verify: [[IK.bp.bx, 15.55, 0.0001], [IK.bp.by, 15.75, 0.0001], [IK.bp.shift, hyp(-1.5, 2.5) * 3.7, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Tek bir anemometre okuması hamleler yüzünden ${fmt(IK.av.e, 1)} m/s yanılabiliyor; etkin sürüklenme süresi ${fmt(IK.av.t, 1)} s. Bu hata pakette kaç metre eder? ${IK.av.n1} ve ${IK.av.n2} bağımsız ölçümün ortalaması bunu ne kadar küçültür?`,
      hint: 'Rastgele hata √n kat küçülür.',
      solution: [
        `Tek ölçüm: ${fmt(IK.av.e, 1)} × ${fmt(IK.av.t, 1)} = ${fmt(IK.av.one, 2)} m.`,
        `${IK.av.n1} ölçüm: ${fmt(IK.av.one, 2)} / √${IK.av.n1} = ${fmt(IK.av.one, 2)} / ${fmt(Math.sqrt(IK.av.n1), 2)} = ${fmt(IK.av.r1, 2)} m.`,
        `${IK.av.n2} ölçüm: ${fmt(IK.av.one, 2)} / ${fmt(Math.sqrt(IK.av.n2), 2)} = ${fmt(IK.av.r2, 2)} m.`,
        `${IK.av.n2}’tan ${IK.av.n1}’a inmek hatayı √4 = 2 kat büyütür. Ardışık hamleler birbirine benzediği için gerçek kazanç biraz daha azdır.`,
      ],
      answer: `${fmt(IK.av.one, 2)} m → ${fmt(IK.av.r1, 2)} m (n = ${IK.av.n1}) → ${fmt(IK.av.r2, 2)} m (n = ${IK.av.n2})`,
      verify: [[IK.av.r1 / IK.av.r2, 2, 0.0001], [IK.av.r2, 0.4048, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone bırakma noktasına ${IK.mv.v} m/s ile varıyor ve durmadan paketi bırakıyor. Paket havaya yaklaşık ${fmt(IK.mv.tau, 1)} s’de uyduğuna göre fazladan kaç metre gider?`,
      hint: 'Fazladan yol ≈ ilk hız × uyum süresi.',
      solution: [
        'Paketin ilk yatay hızı drone’un hızıdır; havaya uyana kadar bu hızla ilerlemeye devam eder.',
        `Fazladan yol ≈ ${IK.mv.v} × ${fmt(IK.mv.tau, 1)} = ${fmt(IK.mv.d, 1)} m.`,
        'Örnek kod bu yüzden bırakmadan önce `bekle(1500)` ile durur.',
      ],
      answer: `≈ ${fmt(IK.mv.d, 1)} m`,
      verify: [[IK.mv.d, 2.4, 0.0001]],
    },
    {
      kind: 'turetme', diff: 3,
      q: `Paraşütün direnci F = ½·ρ·C_d·A·v². Limit hızın v = √(2·m·g / (ρ·C_d·A)) olduğunu türet ve m = ${IK.lt.m} kg, C_d ≈ ${fmt(IK.lt.cd, 1)} (tipik paraşüt), A = ${fmt(IK.lt.A, 1)} m² için hesapla.`,
      hint: 'Limit hızda ivme sıfır.',
      solution: [
        'Düşey kuvvetler: aşağı m·g, yukarı ½·ρ·C_d·A·v². Newton: m·a = m·g − ½·ρ·C_d·A·v².',
        'Hız arttıkça direnç büyür, a küçülür. Limit hızda a = 0: m·g = ½·ρ·C_d·A·v².',
        'v² = 2·m·g / (ρ·C_d·A) → v = √(2·m·g / (ρ·C_d·A)).',
        `Sayılar: v = √(2 × ${IK.lt.m} × 9,81 / (1,225 × ${fmt(IK.lt.cd, 1)} × ${fmt(IK.lt.A, 1)})) = √${fmt(IK.lt.v ** 2, 2)} = ${fmt(IK.lt.v, 2)} m/s.`,
        'Yorum: dersteki ≈ 4 m/s ile uyumlu; kütle 2 katına çıkarsa limit hız √2 katına çıkar.',
      ],
      answer: `v = √(2mg/(ρC_dA)) ≈ ${fmt(IK.lt.v, 2)} m/s`,
      verify: [[0.5 * RHO * IK.lt.cd * IK.lt.A * IK.lt.v ** 2, IK.lt.m * G, 0.0001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Aynı paraşütle paketin kütlesi iki katına çıkarılıyor. ${IK.hv.h} m’den, ${IK.hv.w} m/s rüzgârda sürüklenme ve yere çarpma hızı nasıl değişir? (Hafif paket ${IK.VD} m/s ile iniyor.)`,
      hint: 'Limit hız √m ile orantılı.',
      solution: [
        `Yeni iniş hızı: ${IK.VD} × √2 = ${fmt(IK.hv.v2, 2)} m/s.`,
        `Hafif: t = ${IK.hv.h}/${IK.VD} − 0,3 = ${fmt(IK.hv.t1, 2)} s → sürüklenme ${fmt(IK.hv.d1, 1)} m.`,
        `Ağır: t = ${IK.hv.h}/${fmt(IK.hv.v2, 2)} − 0,3 = ${fmt(IK.hv.t2, 2)} s → sürüklenme ${fmt(IK.hv.d2, 1)} m.`,
        `Sürüklenme azalır ama yere çarpma hızı ${fmt(IK.hv.v2, 2)} m/s’ye çıkar (enerji 4 kat: kütle 2 × hız² 2): kırılgan yük için daha büyük paraşüt gerekir.`,
      ],
      answer: `Sürüklenme ${fmt(IK.hv.d1, 1)} → ${fmt(IK.hv.d2, 1)} m; çarpma ${IK.VD} → ${fmt(IK.hv.v2, 2)} m/s`,
      verify: [[IK.hv.d2, 8.7, 0.002]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Hava ikmali kodu aşağıda. Her bölümün görevini açıkla. `float by = TY - wy * t;` satırı yanlışlıkla `TY + wy * t` yazılsaydı ne olurdu?',
      given: ['for (int i = 0; i < 40; i++) { wx += ruzgarX(); wy += ruzgarY(); bekle(100); }', 'wx /= 40;  wy /= 40;', 'float t = irtifa() / 4.0 - 0.3;', 'float bx = TX - wx * t;', 'float by = TY - wy * t;'],
      hint: 'Ortalama, süre, rüzgâra karşı kaydırma.',
      solution: [
        'Döngü: 40 ölçüm × 0,1 s = 4 s boyunca rüzgâr bileşenleri toplanır; bölme ortalamayı verir (hamlelerin etkisi azalır).',
        '`t`: irtifadan etkin sürüklenme süresi (h/4 − 0,3).',
        '`bx`, `by`: bırakma noktası hedeften rüzgâr × t kadar rüzgârın geldiği yöne kaydırılır.',
        'İşaret ters yazılırsa kaydırma rüzgârın gittiği yöne yapılır: paket bırakma noktasından da aynı yöne sürüklenir; Y’de hata 2 × wy × t olur (ör. 2 m/s, 3,2 s → 12,8 m).',
      ],
      answer: '4 s ortalama → t → rüzgâra karşı kaydırma; işaret tersse Y hatası 2·wy·t’ye çıkar.',
    },
    {
      kind: 'yorum', diff: 2,
      q: `Hava raporu “kuzeyden ${IK.nw.w} m/s rüzgâr” diyor. Anemometre ruzgarY() için yaklaşık ne okur? Paket ${IK.nw.h} m’den bırakılacaksa bırakma noktası hedefin hangi yanında ve kaç metre uzakta olmalı?`,
      hint: 'Kuzeyden esen rüzgâr güneye gider.',
      solution: [
        `“Kuzeyden” rüzgârın geldiği yöndür: hava güneye gider, ruzgarY() ≈ ${fmt(IK.nw.wy, 0)} m/s.`,
        `t = ${IK.nw.h}/4 − 0,3 = ${fmt(IK.nw.t, 1)} s; by = TY − (${fmt(IK.nw.wy, 0)}) × ${fmt(IK.nw.t, 1)} = TY + ${fmt(IK.nw.dy, 1)}.`,
        `Bırakma noktası hedefin ${fmt(IK.nw.dy, 1)} m kuzeyinde: rüzgârın geldiği yanda.`,
        'Değerlendirme: “geldiği yön ↔ gittiği yön” ayrımı ve işaretin formülde korunması.',
      ],
      answer: `ruzgarY ≈ ${fmt(IK.nw.wy, 0)} m/s; hedefin ${fmt(IK.nw.dy, 1)} m kuzeyi`,
      verify: [[IK.nw.dy, 9.6, 0.0001]],
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Hava ikmalinde paketi mümkün olan en alçaktan bırakmanın üç gerekçesini yaz. Neden yine de çok alçaktan bırakılamaz?',
      hint: 't, belirsizlik, modellenmeyen etkiler.',
      solution: [
        'Sürüklenme t ile orantılıdır: alçaktan bırakmak sürüklenmeyi küçültür.',
        'Rüzgâr ölçüm hatasının etkisi de t ile orantılıdır: belirsizlik küçülür.',
        'Rüzgârın yükseklikle hızlanması ve yön değiştirmesi gibi modellenmeyen etkiler kısa düşüşte daha az birikir.',
        'Sınır: paraşütün açılıp limit hıza ulaşması için yükseklik gerekir; ayrıca drone engellerin ve insanların üstünde güvenli yükseklikte kalmalıdır.',
      ],
      answer: 'Daha az sürüklenme, daha az ölçüm hatası etkisi, daha az modellenmeyen etki; ama paraşütün açılması ve güvenli yükseklik gerekir.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Bir köye rüzgârlı havada ilaç paketi bırakacak otonom görevi tasarla: ölçüm, hesap, uçuş, bırakma ve doğrulama adımlarını sırala; her adımı gerekçelendir ve hata kaynaklarını belirt.',
      hint: 'Ölç → hesapla → git → dur → bırak → gözle.',
      solution: [
        '1. Kalkış ve hedefe yakın, güvenli yükseklikte bekleme; rüzgârı birkaç saniye (ör. 40 × 0,1 s) ortala: hamlelerin etkisi √n kat azalır.',
        '2. t = h/4 − 0,3 ve bırakma noktası b = hedef − rüzgâr·t; işaretleri formülde koru.',
        '3. Bırakma noktasına git ve dur (`bekle(1500)`): paketin ilk hızı drone’un hızıdır.',
        '4. Gerekirse rüzgârı bırakma noktasında yeniden ölçüp ikinci düzeltme yap.',
        '5. Bırak, paket inene kadar bekle, sonucu (isabet) kaydet ve eve dön; pil payını koru.',
        'Hata kaynakları: rüzgârın yükseklikle değişmesi, hamleler, pervane akımının anemometreyi etkilemesi, paraşüt açılma süresi. Önlem: alçak bırakma, deneme paketi, işaretli boş alan.',
      ],
      answer: 'Rüzgârı ortala → t ve bırakma noktası → git, dur → (yeniden ölç) → bırak → bekle, doğrula, dön; alçaktan bırak, alanı boşalt.',
    },
  ],
};

// ------------------------------------------------------------------ 21.17 Fotoğraf haritalama
const HA21 = (() => {
  const o = OLC21.harita;
  const g = { h: 25, s: 23.5, f: 24, n: 6000 };
  g.W = (g.h * g.s) / g.f;
  g.gsd = (g.W * 1000) / g.n;
  const p = { W: 60, D: 45, h: 11, onde: 0.75, yanda: 0.6, v: 5 };
  p.adim = adim21(p.h, p.onde);
  p.aralik = aralik21(p.h, p.yanda);
  p.serit = Math.floor(p.D / p.aralik) + 1;
  p.kare = Math.floor(p.W / p.adim) + 1;
  p.top = p.serit * p.kare;
  p.yol = p.serit * p.W + (p.serit - 1) * (p.D / p.serit);
  p.t = p.yol / p.v;
  const h2 = { h1: 10, h2: 6 };
  h2.k = (h2.h1 / h2.h2) ** 2;
  const y = { h: 10, B: 2.4 };
  y.dz = (y.h / y.B) * gsd21(y.h);
  const m = { h: 9, onde: 0.8, tk: 0.5 };
  m.adim = adim21(m.h, m.onde);
  m.v = m.adim / m.tk;
  const b = { bina: 6, h: 10, onde: 0.7 };
  b.adim = adim21(b.h, b.onde);
  b.iz = D21H.kg * (b.h - b.bina);
  b.p = 1 - b.adim / b.iz;
  return { o, g, p, h2, y, m, b };
})();

const L_HARITA = {
  id: 'l21-harita',
  intro: [
    { h: 'Bir kareden haritaya' },
    { p: 'Aşağı bakan kamera yerde bir dikdörtgen görür (**iz**). Işık merceğin merkezinden düz geçer; üstteki ve alttaki üçgenler benzerdir. İzin boyu yükseklikle doğru orantılı büyür. Bir pikselin yerde kapladığı boya **yer örnekleme aralığı** (GSD) denir ve haritanın ayrıntısını o belirler.' },
    { formula: 'W = h · s / f        GSD = h · s / (f · N)', where: 'h: yükseklik, s: algılayıcının boyu, f: odak uzaklığı, N: o yöndeki piksel sayısı. Görevin kamerasında iz gidiş yönünde 0,8·h, yana 1,2·h’dir.' },
    { h: 'Bindirme' },
    { p: 'Yükseklik, bir noktanın farklı yerlerden çekilmiş kareler arasındaki kaymasından bulunur. Tek kare yalnız yönü verir; üçüncü kare yanlış eşleşmeleri ayıklar. Bu yüzden kareler hem önde hem yanda üst üste bindirilir. p bindirme payıysa her karede yalnız (1 − p) kadar yeni yer görülür.' },
    { formula: 'adım = 0,8·h·(1 − p_önde)        aralık = 1,2·h·(1 − p_yanda)        görüş = 1 / (1 − p_önde)', where: 'adım: iki kare arasındaki yol, aralık: iki şerit arasındaki uzaklık, görüş: bir noktanın aynı şeritte göründüğü kare sayısı' },
    { table: { head: ['Önde bindirme', 'kare', 'alanın 3 karede görülen payı'], rows: ['0.0', '0.30', '0.60', '0.80'].map((k) => [fmt(Number(k)), String(HA21.o.onde[k].n), `%${fmt(HA21.o.onde[k].c3, 0)}`]) } },
    { p: 'Tablo simülasyonda ölçüldü (10 m, yanda 0,55). Yan bindirme şerit sayısını, o da süreyi belirler. Gerçek haritalamada yan bindirmenin asıl işi şeritleri ortak noktalarla birbirine bağlamaktır; görev yalnız görüş saydığı için bunu ölçmez.' },
    { box: 'mistake', text: 'Kamerayı zamana göre tetiklemek (hız değişince bindirme de değişir) ve yüksekliği tam sınıra koymak (irtifa birkaç santimetre oynar, karelerin yarısı sayılmaz).' },
    { recap: ['Yükseklik iki katına çıkarsa piksel boyu iki, alan başına kare sayısı dörtte bir olur.', 'Üç görüş için tek şeritte p ≥ 2/3 gerekir; komşu şerit bu koşulu hafifletir.', 'Tetik yola bağlanır: adım metrede bir kare.'] },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: '3B model çıkarırken bir nokta neden tek fotoğrafta görülmekle yetinmez? İkinci ve üçüncü fotoğrafın işini ayrı ayrı yaz.',
      hint: 'Tek gözle uzaklık kestirmeyi dene.',
      solution: ['Tek fotoğraf, noktanın hangi yönde olduğunu verir. O yön boyunca nokta yakın da olabilir uzak da: uzaklık bilinmez.', 'İkinci fotoğraf başka bir yerden çekilir. İki yönün kesiştiği yer noktanın konumudur. Yüksek nokta iki kare arasında daha çok kayar.', 'Üçüncü fotoğraf sağlamadır: iki karedeki eşleştirme yanlışsa üç yön aynı noktada kesişmez ve hata fark edilir.'],
      answer: 'İkinci kare uzaklığı verir, üçüncü kare eşleştirmeyi doğrular.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Başka bir drone’un kamerası ${fmt(HA21.g.s, 1)} mm genişliğinde bir algılayıcı, ${HA21.g.f} mm odaklı bir mercek ve ${bin(HA21.g.n)} piksel genişliğe sahip. ${HA21.g.h} m’den bir karenin yerdeki genişliğini ve GSD’yi bul.`,
      hint: 'Önce iz, sonra piksel sayısına böl.',
      solution: [`W = h·s/f = ${HA21.g.h} · ${fmt(HA21.g.s, 1)} / ${HA21.g.f} = ${fmt(HA21.g.W, 1)} m.`, `GSD = ${bin(HA21.g.W * 1000)} mm / ${bin(HA21.g.n)} = ${fmt(HA21.g.gsd)} mm.`],
      answer: `W ≈ ${fmt(HA21.g.W, 1)} m, GSD ≈ ${fmt(HA21.g.gsd, 1)} mm`,
      verify: [[HA21.g.gsd, 4.0799, 0.001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Görevin kamerasıyla **9 m**’den, önde **%80** bindirmeyle uçuyorsun. Kaç metrede bir kare çekmelisin? Bir nokta aynı şeritte kaç karede görünür?',
      solution: [`Kare boyu 0,8 · 9 = 7,2 m. Yeni bölüm %20: 7,2 · 0,2 = ${fmt(HA21.m.adim)} m.`, 'Görüş sayısı = 1 / (1 − 0,8) = 5.'],
      answer: `${fmt(HA21.m.adim)} m’de bir; 5 kare`,
      verify: [[HA21.m.adim, 7.2 / 5, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Kamera art arda iki kareyi en az **${fmt(HA21.m.tk, 1)} s** arayla kaydedebiliyor. Bir önceki sorudaki plan için en yüksek uçuş hızı nedir? Hızı artırmak istersen hangi iki sayıyı değiştirebilirsin, bedeli ne olur?`,
      given: ['v = adım / süre'],
      solution: [`v = ${fmt(HA21.m.adim)} / ${fmt(HA21.m.tk, 1)} = ${fmt(HA21.m.v)} m/s.`, 'Adımı büyütmek için ya bindirme azaltılır (bir nokta daha az karede görünür) ya da yükseklik artırılır (piksel yerde büyür, ayrıntı azalır).'],
      answer: `${fmt(HA21.m.v)} m/s; bindirmeden ya da ayrıntıdan vazgeçilir`,
      verify: [[HA21.m.v * HA21.m.tk * 5, 7.2, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `${HA21.p.W} × ${HA21.p.D} m’lik bir tarla ${HA21.p.h} m’den, önde 0,75 ve yanda 0,60 bindirmeyle taranacak. Şeritler uzun kenar boyunca. Şerit sayısını, toplam kareyi ve ${HA21.p.v} m/s ile yaklaşık tarama süresini bul (şeritler alanı eşit bölsün, dönüşlerdeki yavaşlamayı sayma).`,
      given: ['şerit = (int)(derinlik / aralık) + 1', 'şerit başına kare = (int)(uzunluk / adım) + 1'],
      solution: [`adım = 0,8 · ${HA21.p.h} · 0,25 = ${fmt(HA21.p.adim)} m; aralık = 1,2 · ${HA21.p.h} · 0,4 = ${fmt(HA21.p.aralik)} m.`, `Şerit: ${HA21.p.D} / ${fmt(HA21.p.aralik)} = ${fmt(HA21.p.D / HA21.p.aralik, 1)} → ${HA21.p.serit}. Şerit başına kare: ${HA21.p.W} / ${fmt(HA21.p.adim)} = ${fmt(HA21.p.W / HA21.p.adim, 1)} → ${HA21.p.kare}.`, `Toplam ${HA21.p.serit} · ${HA21.p.kare} = ${HA21.p.top} kare.`, `Yol: ${HA21.p.serit} · ${HA21.p.W} + ${HA21.p.serit - 1} · ${fmt(HA21.p.D / HA21.p.serit)} = ${fmt(HA21.p.yol, 0)} m; süre ≈ ${fmt(HA21.p.t, 0)} s.`],
      answer: `${HA21.p.serit} şerit, ${HA21.p.top} kare, ≈ ${fmt(HA21.p.t, 0)} s (gerçekte dönüşler yüzünden daha uzun)`,
      verify: [[HA21.p.top, 9 * 28, 1e-9], [HA21.p.t, (540 + 40) / 5, 1e-6]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Uçuş yüksekliği ${HA21.h2.h1} m’den ${HA21.h2.h2} m’ye iner, bindirmeler aynı kalırsa GSD ve alan başına kare sayısı kaç katına çıkar ya da iner?`,
      solution: [`GSD yükseklikle doğru orantılı: ${HA21.h2.h2} / ${HA21.h2.h1} = ${fmt(HA21.h2.h2 / HA21.h2.h1, 1)} katı (daha ince ayrıntı).`, `Adım da aralık da ${fmt(HA21.h2.h2 / HA21.h2.h1, 1)} katına iner. Kare sayısı 1 / (0,6 · 0,6) = ${fmt(HA21.h2.k)} katına çıkar.`],
      answer: `GSD 0,6 katı; kare sayısı ≈ ${fmt(HA21.h2.k, 1)} katı`,
      verify: [[HA21.h2.k, 1 / (adim21(6, 0.7) / adim21(10, 0.7)) / (aralik21(6, 0.5) / aralik21(10, 0.5)), 1e-9]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Drone ${HA21.b.h} m’den, önde %70 bindirmeyle uçuyor. Alanda **${HA21.b.bina} m** yüksekliğinde bir bina var. Çatıda gerçek bindirme yüzde kaçtır? Çatıdaki bir nokta aynı şeritte kaç karede görünür?`,
      hint: 'Çatı kameraya daha yakın: iz orada küçülür, adım ise aynı kalır.',
      solution: [`Adım yere göre seçilmiş: 0,8 · 10 · 0,3 = ${fmt(HA21.b.adim, 1)} m.`, `Çatıya uzaklık ${HA21.b.h} − ${HA21.b.bina} = ${HA21.b.h - HA21.b.bina} m; oradaki kare boyu 0,8 · 4 = ${fmt(HA21.b.iz, 1)} m.`, `Bindirme = 1 − ${fmt(HA21.b.adim, 1)} / ${fmt(HA21.b.iz, 1)} = %${fmt(HA21.b.p * 100, 0)}.`, `Görüş = 3,2 / 2,4 = ${fmt(1 / (1 - HA21.b.p), 1)}: çatı aynı şeritte çoğunlukla tek karede görünür ve modelde bozulur.`],
      answer: `≈ %${fmt(HA21.b.p * 100, 0)} bindirme, ortalama ${fmt(1 / (1 - HA21.b.p), 1)} kare`,
      verify: [[HA21.b.p, 0.25, 1e-9]],
    },
    {
      kind: 'turetme', diff: 3,
      q: `Kamera B kadar ilerleyip iki kare çekiyor. h metre aşağıdaki bir noktanın görüntüdeki kayması d = f·B/h’dir. Kaymayı bir piksel yanlış ölçmenin yükseklikte yaklaşık (h/B)·GSD kadar hata yaptığını göster. h = ${HA21.y.h} m, B = ${fmt(HA21.y.B, 1)} m ve GSD = ${fmt(gsd21(10))} mm için hesapla.`,
      hint: 'd’nin h’ye göre türevini al; GSD = h·(piksel boyu)/f.',
      solution: ['d = f·B/h → |Δd| = (f·B/h²)·Δh.', 'Buradan Δh = (h²/(f·B))·Δd.', 'Δd bir piksel boyu (a) ise h·a/f = GSD’dir. Δh = (h/B)·(h·a/f) = (h/B)·GSD.', `Sayılar: (${HA21.y.h} / ${fmt(HA21.y.B, 1)}) · ${fmt(gsd21(10))} = ${fmt(HA21.y.dz, 1)} mm.`, 'Taban B küçüldükçe hata büyür. Çok yüksek bindirme bu yüzden tek bir çift için iyi değildir; yazılım birkaç kare aralıklı çiftleri de kullanır.'],
      answer: `Δh ≈ (h/B)·GSD ≈ ${fmt(HA21.y.dz, 1)} mm`,
      verify: [[HA21.y.dz, ((10 / 2.4) * 12000) / 5472, 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: `Önde bindirmeyi 0,30’dan 0,45’e çıkarmak kare sayısını yalnız ${HA21.o.onde['0.30'].n}’ten ${HA21.o.onde['0.45'].n}’e çıkardı, ama üç karede görülen alanın payı %${fmt(HA21.o.onde['0.30'].c3, 0)} iken %${fmt(HA21.o.onde['0.45'].c3, 0)} oldu. 0,60’tan 0,80’e çıkarmak ise kareyi iki katına çıkarıp yalnız birkaç puan kazandırdı. Bu iki davranışı açıkla.`,
      hint: 'Her noktayı ortalama iki şerit görüyor. Şerit başına kaç görüş gerekir?',
      solution: ['Şeritler yanda yarıdan çok bindiği için noktaların çoğu iki şeritte görünür. İki şeritte toplam üç görüş için şerit başına 1,5 görüş gerekir: 1/(1 − p) = 1,5 → p ≈ 0,33.', '0,30 bu eşiğin hemen altında, 0,45 üstündedir. Eşiği geçince alanın büyük bölümü birden üç görüşe ulaşır.', '0,60’tan sonra alanın neredeyse tamamı zaten üç görüşü geçmiştir. Eklenen kareler sayıyı 5’ten 10’a çıkarır, ama “en az üç” ölçütü bunu görmez. Kazanç yalnız kenarlardaki son birkaç hücredir.'],
      answer: 'Üç görüş bir eşik ölçütüdür: iki şeritle eşik p ≈ 0,33’tür. Eşiğin yakınında küçük artış çok, üstünde ise az kazandırır.',
    },
    {
      kind: 'yorum', diff: 2,
      q: `Görev, yan bindirme 0,10 iken iki şeritle ${fmt(HA21.o.yanda['0.10'].t, 0)} saniyede geçiyor; 0,55 ile ${fmt(HA21.o.yanda['0.55'].t, 0)} saniye sürüyor. Arkadaşın “0,10 daha iyi, hem hızlı hem geçerli” diyor. Gerçek bir haritalama işi için ona iki gerekçeyle yanıt ver.`,
      solution: ['Yazılım kareleri ortak noktalardan birbirine bağlar. İki şerit yalnız aralarındaki ortak banttan bağlanır. Şeritler 10 m aralıklı, kare 12 m geniş: ortak bant 2 m’dir. Bağ zayıfsa şeritler birbirine göre kayar ya da bükülür.', 'Drone rüzgârda yana oynar. İki şerit ters yönlere yarımşar metre kayarsa bandın yarısı gider; yüksek yapıların üstünde boşluk kalır.', 'Görev yalnız görüş sayısını ölçüyor. Ölçülmeyen bir özelliği görevden geçmek kanıtlamaz.'],
      answer: 'Şeritler zayıf bağlanır ve küçük kaymalar boşluk bırakır; görev bunları ölçmediği için geçer.',
    },
    {
      kind: 'kod', diff: 2,
      q: 'Kamerayı süreye değil yola göre tetikleyen `void serit(float xa, float xb, float adim)` işlevini yaz. Drone şeridin başındadır; y = 0, yükseklik 10 m. İlk kare şeridin başında çekilsin.',
      given: ['`yonel(x, y, h)`: hedefi verir, beklemez', '`konumX()`, `fotografCek()`, `bekle(ms)`'],
      hint: 'Bir sonraki karenin yolunu bir değişkende tut.',
      solution: ['Başla: `yonel(xb, 0, 10); float sonraki = 0; float L = abs(xb - xa);`', 'Döngü: `while (sonraki <= L + 0.1) { float yol = abs(konumX() - xa); if (yol >= sonraki - 0.2) { fotografCek(); sonraki += adim; } bekle(50); }`', '`sonraki` çekilecek karenin yoludur; 0’dan başladığı için ilk kare şeridin başındadır.', '0,2 m’lik erken pay, 50 ms’lik döngüde gidilen yolu karşılar.', '`abs` sayesinde işlev ters yönde de çalışır.'],
      answer: 'Döngü: yol ≥ sonraki − 0,2 ise çek ve sonraki += adım.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Okulunun 80 × 50 m’lik bahçesinin 3B modelini çıkaracaksın. İçinde 7 m yüksekliğinde bir bina var. İstenen ayrıntı: piksel en çok 4 mm. Görevin kamerasını kullanarak yükseklik, iki bindirme, şerit yönü ve hız seç; her seçimi gerekçelendir. (Uçuş izni ve insanların olmadığı bir saat ayrıca gerekir.)',
      hint: 'Önce GSD’den en büyük yüksekliği bul, sonra çatıdaki bindirmeyi denetle.',
      solution: [`Yükseklik: GSD = ${fmt(gsd21(1), 3)} mm · h ≤ 4 mm → h ≤ ${fmt(4 / gsd21(1), 1)} m. Sınıra pay bırak: 17 m seç (GSD ≈ ${fmt(gsd21(17), 1)} mm).`, `Çatı kameraya 10 m uzaktadır. Çatıda %67 bindirme istenirse adım ≤ 0,8 · 10 · 0,33 ≈ 2,7 m olmalı. Yere göre bu 1 − 2,7 / 13,6 = %80 önde bindirme demektir.`, 'Yan bindirme: çatıda %40 kalsın → aralık = 1,2 · 10 · 0,6 = 7,2 m; yere göre 1 − 7,2 / 20,4 ≈ %65.', 'Şeritler 80 m’lik kenar boyunca: dönüş sayısı az olur. Şerit: 50 / 7,2 → 7.', 'Hız: kare aralığı 2,7 / v. Kamera 0,7 s’de bir kaydedebiliyorsa v ≤ 3,9 m/s; bulanıklık için poz süresi 1 pikseli geçmesin: 3,7 mm / 3,9 m/s ≈ 1/1000 s.', 'Duvarlar aşağı bakan kamerayla az görünür; bina çevresinde eğik kamerayla bir tur eklemek modeli düzeltir.'],
      answer: 'Örnek: 17 m, önde ≈ %80, yanda ≈ %65, uzun kenar boyunca 7 şerit, ≈ 3,9 m/s. Ölçüt: seçimler çatıya göre denetlenmiş ve gerekçelendirilmiş olmalı.',
    },
  ],
};

// ------------------------------------------------------------------ 21.18 En kısa tur
const EK = (() => {
  const o = OLC21.dagitim;
  const c = { P: [[0, 0], [0, 6], [8, 6], [8, 0]] };
  c.L1 = turBoyu21(c.P, [0, 1, 2, 3]);
  c.L2 = turBoyu21(c.P, [0, 2, 1, 3]);
  const nn = { P: [[0, 0], [3, 0], [-4, 0], [12, 0], [-13, 0]] };
  nn.L = turBoyu21(nn.P, enYakin21(nn.P));
  nn.best = turBoyu21(nn.P, ikiOpt21(nn.P, enYakin21(nn.P)).t);
  const v = (o.liste.yol - o.ornek.yol) / (o.liste.t - o.ornek.t);
  const s = (o.ornek.t - o.ornek.yol / v) / 7;
  const tm = { L: 240, n: 10, v: 5, s: 12 };
  tm.T = tm.L / tm.v + tm.n * tm.s;
  tm.T1 = (tm.L * 0.8) / tm.v + tm.n * tm.s;
  tm.T2 = tm.L / tm.v + tm.n * (tm.s - 3);
  const y = { m: 1.5, p: 0.4, n: 3 };
  y.k = ((y.m + y.n * y.p) / y.m) ** 1.5;
  const b = { mah: 5000, pay: 0.7, I: 18, tur: 150 };
  b.sn = (b.mah * b.pay * 3.6) / b.I;
  b.n = Math.floor(b.sn / b.tur);
  const f12 = [...Array(12).keys()].reduce((x, i) => x * (i + 1), 1);
  return { o, c, nn, v, s, tm, y, b, f12 };
})();

const L_ENKISA = {
  id: 'l21-enkisa',
  intro: [
    { h: 'Hangi sırayla gezmeli?' },
    { p: 'n durağı bir kez gezip eve dönen en kısa turu bulmaya **gezgin satıcı problemi** denir. Olası sıra sayısı n! kadardır: 7 durakta 5040, 15 durakta yaklaşık 1,3 trilyon. Az durakta hepsi denenir; çok durakta önce hızlı bir başlangıç turu kurulur, sonra düzeltilir.' },
    { h: 'İki yöntem' },
    { p: '**En yakın komşu** hep en yakındaki gidilmemiş durağa gider. Hızlıdır ama açgözlüdür: arkada kalan bir durağa sonradan uzun yoldan dönülür. **2-opt** turun bir parçasını ters çevirir; tur kısaldıysa saklar, kısalmadıysa geri çevirir. Hiçbir çevirme işe yaramayınca durur.' },
    { formula: 'A–B ve C–D kesişiyorsa: AB + CD > AD + CB', where: 'üçgen eşitsizliğinin sonucu: kesişen bir tur en kısa olamaz' },
    { table: { head: ['1000 rastgele küme, 7 durak', 'en kısaya oranı', 'en kısayı bulma'], rows: [['en yakın komşu', fmt(EK.o.rast.nn), `%${fmt(EK.o.rast.nnTam * 100, 0)}`], ['+ 2-opt', fmt(EK.o.rast.opt, 3), `%${fmt(EK.o.rast.optTam * 100, 0)}`]] } },
    { h: 'Süre ve pil' },
    { formula: 'T = L / v + n · t_durak        P ∝ m^1,5', where: `görevde ölçülen değerler: v ≈ ${fmt(EK.v, 1)} m/s, t_durak ≈ ${fmt(EK.s, 1)} s. Yük arttıkça havada kalma gücü kütlenin 1,5’inci kuvvetiyle artar.` },
    { box: 'mistake', text: 'Tur boyuna eve dönüşü katmamak; tek bir durak kümesinde işe yarayan yöntemi her yerde iyi sanmak; sürenin çoğu durakta geçerken yalnız yolu kısaltmaya uğraşmak.' },
    { recap: ['n! çok hızlı büyür: her yeni durak sayıyı n ile çarpar.', '2-opt yerel en iyide durabilir.', 'Önce sürenin en büyük parçasını bul, sonra onu küçült.', 'Ağır yükü yolun başında bırakmak pil kazandırır.'] },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'En yakın komşu yöntemine neden “açgözlü” denir? Kötü sonuç verdiği bir durak dizilişini tarif et.',
      hint: 'Evin iki yanında duraklar düşün.',
      solution: ['Her adımda yalnız o anki en kısa yola bakar; bu seçimin sonraki adımları nasıl etkileyeceğini hesaplamaz.', 'Evin iki yanına dizilmiş duraklarda yöntem bir sağa bir sola geçebilir ya da bir yandaki durağı atlayıp en sona bırakır. Sonunda o durak için bütün alanı bir kez daha geçer.', 'Seçimler tek tek en iyidir, toplam en iyi değildir.'],
      answer: 'Yalnız bir sonraki adımı en iyiler; ev iki kümenin arasındaysa geride durak bırakıp uzaktan döner.',
    },
    {
      kind: 'hesap', diff: 1,
      q: 'On iki durağın bütün sıraları saniyede **2 milyon** tur ölçen bir bilgisayarla denenecek. Kaç saniye sürer? On üçüncü durak eklenirse?',
      solution: [`12! = ${bin(EK.f12)}.`, `${bin(EK.f12)} / 2 000 000 = ${fmt(EK.f12 / 2e6, 0)} s ≈ 4 dakika.`, `13 durakta 13 katı: ${fmt((EK.f12 * 13) / 2e6 / 60, 0)} dakika.`],
      answer: `≈ ${fmt(EK.f12 / 2e6, 0)} s; 13 durakta ≈ ${fmt((EK.f12 * 13) / 2e6 / 60, 0)} dk`,
      verify: [[EK.f12, 479001600, 1e-12]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Ev (0, 0); duraklar A(0, 6), B(8, 6), C(8, 0) metre. **ev → A → B → C → ev** ve **ev → B → A → C → ev** turlarının boylarını hesapla. Hangisinde yollar kesişiyor?',
      solution: ['Birinci tur dikdörtgenin çevresidir: 6 + 8 + 6 + 8 = 28 m.', 'İkinci tur: ev–B köşegen √(8² + 6²) = 10, B–A 8, A–C köşegen 10, C–ev 8. Toplam 36 m.', 'İki köşegen dikdörtgenin ortasında kesişir. Çaprazı açmak 8 m kazandırır.'],
      answer: '28 m ve 36 m; ikincisi kesişiyor',
      verify: [[EK.c.L1, 28, 1e-9], [EK.c.L2, 36, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Duraklar düz bir yol üstünde: ev 0, duraklar +3, −4, +12 ve −13 m. En yakın komşu turunu adım adım yaz, uzunluğunu bul ve en kısa turla karşılaştır.',
      hint: 'Düz yolda en kısa tur her iki uca bir kez gidip dönmektir.',
      solution: ['0 → +3 (3) → −4 (7) → −13 (9) → +12 (25) → 0 (12).', `Toplam 3 + 7 + 9 + 25 + 12 = ${fmt(EK.nn.L, 0)} m.`, 'En kısa: 2 · 12 + 2 · 13 = 50 m.', `Fark ${fmt(EK.nn.L - 50, 0)} m, %${fmt((EK.nn.L / 50 - 1) * 100, 0)}.`],
      answer: `${fmt(EK.nn.L, 0)} m; en kısa 50 m`,
      verify: [[EK.nn.L, 56, 1e-9], [EK.nn.best, 50, 1e-9]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'A–B ve C–D yolları bir X noktasında kesişiyor. AB + CD > AD + CB olduğunu göster. Bundan “en kısa tur kendini kesmez” sonucu nasıl çıkar? Üç nokta bir doğru üzerindeyse ne değişir?',
      hint: 'AXD ve CXB üçgenleri.',
      solution: ['X, AB’nin üstündedir: AB = AX + XB. Aynı biçimde CD = CX + XD.', 'AXD üçgeninde AX + XD > AD. CXB üçgeninde CX + XB > CB.', 'Topla: AX + XB + CX + XD > AD + CB, yani AB + CD > AD + CB.', 'Turda kesişme varsa bu iki yol yerine A–D ve C–B konur (aradaki parça ters çevrilir). Tur hâlâ bütün durakları gezer ama daha kısadır. Öyleyse kesişen tur en kısa olamaz.', 'Noktalar aynı doğru üzerindeyse üçgen düzleşir ve > yerine ≥ gelir: iki tur eşit uzunlukta olabilir.'],
      answer: 'Üçgen eşitsizliği iki kez yazılıp toplanır; kesişmeyi açmak turu kısaltır.',
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir dağıtımda yol ${EK.tm.L} m, hız ${EK.tm.v} m/s, ${EK.tm.n} durak var ve her durak ${EK.tm.s} s tutuyor. (a) Süre kaç saniye? (b) Turu %20 kısaltmak mı, her durağı 3 s kısaltmak mı daha çok kazandırır?`,
      solution: [`T = ${EK.tm.L} / ${EK.tm.v} + ${EK.tm.n} · ${EK.tm.s} = 48 + 120 = ${fmt(EK.tm.T, 0)} s.`, `Yol %20 kısalırsa: 38,4 + 120 = ${fmt(EK.tm.T1, 1)} s, kazanç ${fmt(EK.tm.T - EK.tm.T1, 1)} s.`, `Durak 9 s olursa: 48 + 90 = ${fmt(EK.tm.T2, 0)} s, kazanç ${fmt(EK.tm.T - EK.tm.T2, 0)} s.`],
      answer: `${fmt(EK.tm.T, 0)} s; durakları kısaltmak üç kat fazla kazandırır`,
      verify: [[EK.tm.T, 168, 1e-9], [(EK.tm.T - EK.tm.T2) / (EK.tm.T - EK.tm.T1), 30 / 9.6, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone paketsiz ${fmt(EK.y.m, 1)} kg. Her biri ${fmt(EK.y.p, 1)} kg üç paketle kalkarsa havada kalma gücü paketsiz hâlin kaç katıdır? (P ∝ m^1,5)`,
      solution: [`Kütle oranı: (${fmt(EK.y.m, 1)} + 1,2) / ${fmt(EK.y.m, 1)} = ${fmt(2.7 / 1.5, 1)}.`, `Güç oranı: 1,8^1,5 = ${fmt(EK.y.k)}.`, 'Kütle %80 arttı, güç %140’tan fazla arttı. Paketleri erken bırakmanın kazancı buradan gelir.'],
      answer: `≈ ${fmt(EK.y.k, 1)} katı`,
      verify: [[EK.y.k, 1.8 * Math.sqrt(1.8), 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir dağıtım drone’u ortalama ${EK.b.I} A çekiyor, pili ${EK.b.mah} mAh. Pilin %70’i kullanılacak ve bir tur ${EK.b.tur} s sürüyor. Kaç tam tur yapılır? Son turdan sonra kaç saniyelik kullanılabilir pay kalır?`,
      solution: [`Kullanılabilir yük: ${EK.b.mah} · 0,7 = 3500 mAh = 12 600 A·s.`, `Süre: 12 600 / ${EK.b.I} = ${fmt(EK.b.sn, 0)} s.`, `Tur: ${fmt(EK.b.sn, 0)} / ${EK.b.tur} = ${fmt(EK.b.sn / EK.b.tur, 2)} → ${EK.b.n} tur, ${fmt(EK.b.sn - EK.b.n * EK.b.tur, 0)} s pay.`],
      answer: `${EK.b.n} tur, ${fmt(EK.b.sn - EK.b.n * EK.b.tur, 0)} s pay`,
      verify: [[EK.b.sn, 700, 1e-9]],
    },
    {
      kind: 'kod', diff: 2,
      q: 'Bir arkadaşın tur boyunu `float t = 0; for (int i = 0; i < N; i++) t += uzak(tur[i], tur[i + 1]); return t;` diye hesapladı. `tur[0]` ev, `tur[1]…tur[N]` duraklar. Hata nedir? 2-opt bu işlevle nasıl bir tura yönelir? Düzelt.',
      solution: ['Döngü evden son durağa kadar toplar; son duraktan eve dönüş yoktur.', '2-opt bu yüzden evden en uzakta biten turları da kısa sanar: açık bir yol bulur, kapalı tur değil.', 'Düzeltme: toplamı `float t = uzak(tur[N], 0);` ile başlatmak ya da döngüden sonra `t += uzak(tur[N], tur[0]);` yazmak.', 'Pil payı da eksik hesaplanır; gerçek uçuşta en pahalı hata budur.'],
      answer: 'Eve dönüş eksik; `t = uzak(tur[N], 0)` ile başlat.',
    },
    {
      kind: 'kod', diff: 3,
      q: '2-opt her denemede `turBoyu()` çağırıp bütün turu yeniden topluyor. i…j parçası ters çevrilince yalnız iki yol değişir. Kazancı bütün turu toplamadan veren tek satırı yaz. (`tur[N]`’den sonra eve dönüldüğünü unutma.)',
      hint: 'Değişen yollar parçanın iki ucundadır; içerdekiler aynı kalır.',
      solution: ['Parçadan önceki durak `int p = tur[i - 1];`, sonraki durak `int s = j < N ? tur[j + 1] : 0;`.', 'Kazanç: `float kazanc = uzak(p, tur[i]) + uzak(tur[j], s) - uzak(p, tur[j]) - uzak(tur[i], s);`', '`if (kazanc > 0.01)` ise parça ters çevrilir. Çevirip geri çevirmek gerekmez.', 'Parçanın içindeki yollar iki yönde de aynı uzunlukta olduğu için hesaba girmez. 100 durakta deneme başına 101 toplama yerine 4 uzaklık hesaplanır.'],
      answer: 'kazanc = uzak(p, tur[i]) + uzak(tur[j], s) − uzak(p, tur[j]) − uzak(tur[i], s)',
    },
    {
      kind: 'yorum', diff: 2,
      q: `Görevde 2-opt kapatılınca hesaplanan tur 108,8 m’den 111,7 m’ye çıkıyor, ama uçuşta ne puan ne süre belirgin değişiyor. Altı yeni durakta ise tur 69,1 m yerine 93,9 m oluyor. Bir arkadaşın “2-opt’u silelim, kod kısalsın” diyor. Ne dersin?`,
      solution: ['3 m, 5 m/s ile yarım saniyeden biraz fazla eder. Drone’un duraklardaki aşımı ve GPS oynaması bundan büyüktür; fark ölçümde kaybolur.', 'Bu, 2-opt’un işe yaramadığını değil, bu yedi durakta en yakın komşunun şanslı olduğunu gösterir. Duraklar her gün değişir.', 'Yeni kümede fark 25 m’dir. Yöntem tek örneğe göre değil, çok sayıda örneğe göre seçilir: rastgele kümelerde en yakın komşu en kısa turu yalnız beşte bir bulur.', 'Yedi durakta 2-opt’un hesabı bir an sürer. Silmenin kazancı yok, riski var.'],
      answer: 'Silme: tek küme kanıt değildir, 2-opt neredeyse bedavadır ve başka duraklarda onlarca metre kazandırır.',
    },
    {
      kind: 'yorum', diff: 2,
      q: `2-opt 1000 rastgele kümenin %${fmt(EK.o.rast.optTam * 100, 0)}’inde en kısa turu buldu, kalanında bulamadı. Neden bazen takılır? Daha iyisini bulmak için iki yol öner.`,
      hint: 'Tek bir parça çevirmekle ulaşılamayan bir tur düşün.',
      solution: ['2-opt yalnız turu kısaltan çevirmeleri kabul eder. Daha kısa bir tura ulaşmak için önce uzatan bir adım gerekiyorsa oraya hiç gidemez: yerel en iyide kalır.', 'Birinci yol: farklı başlangıçlar. En yakın komşuyu her duraktan ayrı ayrı başlat, her birini 2-opt ile düzelt, en kısasını al.', 'İkinci yol: arada bir uzatan değişikliği de kabul etmek ya da turu rastgele bozup yeniden düzeltmek.', 'Yedi durakta en kolayı bütün 5040 sırayı denemektir.'],
      answer: 'Yalnız kısaltan adımı kabul ettiği için yerel en iyide kalır; birçok başlangıç ya da ara sıra bozma işe yarar.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Bir eczane drone’u günde 12 eve ilaç götürecek. Drone bir seferde en çok 4 paket taşıyor, pil bir seferde 6 dakika güvenli uçuş veriyor, durak başına 15 saniye gerekiyor. Bazı ilaçlar öğleden önce ulaşmalı. Rotaları kuran programı tasarla: girdiler, adımlar, denetimler ve sonucu nasıl sınayacağın.',
      solution: ['Girdiler: ev konumları, paket kütlesi, saat sınırı, yasak bölgeler, ölçülmüş hız ve durak süresi.', 'Bölme: öğleden önce gidecekleri ayır. Kalanları birbirine yakın dörtlü kümelere böl (ör. eczaneden bakılan yöne göre sırala, dörderli al).', 'Her küme için en yakın komşu + 2-opt. Dört durakta 24 sıra vardır; hepsini denemek daha basittir.', 'Süre denetimi: T = L/v + 4 · 15 s ≤ 360 s. Aşarsa kümeden bir durak çıkar.', 'Küme sınırındaki durakları komşu kümeye taşımayı dene, toplam yol kısalıyorsa sakla.', 'Her seferden sonra pil ölçülür; pay azsa sefer başlamadan pil değişir. İlaç teslimi onaylanmazsa paket geri getirilir.', 'Sınama: önce simülasyonda rastgele 100 günlük sipariş üret, süre ve pil sınırını aşan sefer sayısını say. Sonra boş arazide iki seferlik deneme.'],
      answer: 'Saat sınırına ve yakınlığa göre dörtlü kümeler, her kümede en kısa tur, süre ve pil denetimi, simülasyonda çok sayıda rastgele günle sınama.',
    },
  ],
};

// ------------------------------------------------------------------ 21.19 Eğri üstünde uçmak
const EG = (() => {
  const o = OLC21.gosteri;
  const c = { r: 6, v: 3 };
  c.du = c.v / c.r;
  c.T = (2 * Math.PI * c.r) / c.v;
  const n = { dx: 0.018, dh: -0.024, v: 1.5 };
  n.ds = Math.hypot(n.dx, n.dh) / 0.01;
  n.du = (n.v * 0.05) / n.ds;
  const egim = [20, 45, 90].map((a) => ({ a, v: Math.min(3, 1.2 / Math.sin(rad(a))) }));
  const s8 = { a: 5, b: 3 };
  s8.r = hyp(s8.a, 2 * s8.b);
  s8.sin = (2 * s8.b) / s8.r;
  s8.v = 1.2 / s8.sin;
  const k = { R: 0.5, v: 2, alim: 4 };
  k.a = k.v ** 2 / k.R;
  k.eg = deg(Math.atan(k.a / G));
  k.v2 = Math.sqrt(k.alim * k.R);
  return { o, c, n, egim, s8, k };
})();

const L_EGRI = {
  id: 'l21-egri',
  intro: [
    { h: 'Eğriyi parametreyle yazmak' },
    { p: 'Kendi üstüne dönen bir şekil `h = f(x)` diye yazılamaz. İki koordinat ortak bir **parametreye** bağlanır: x(u) ve h(u). u bir adres gibidir; hangi noktada olduğunu söyler, oraya ne zaman varılacağını söylemez. Zamanı kod belirler: u’yu ne kadar hızlı artırırsan nokta o kadar hızlı yürür.' },
    { formula: 'v = |r′(u)| · du/dt        |r′(u)| ≈ √(Δx² + Δh²) / Δu', where: '|r′(u)|: u bir birim artınca alınan yol (m). Kodda Δu = 0,01 ile ölçülür (sayısal türev).' },
    { p: 'Sabit hız istiyorsan her turda **Δu = v · Δt / |r′(u)|** kadar ilerlersin. Türevin sıfıra indiği keskin uçlarda bölme büyür; payda alt sınırla korunur.' },
    { h: 'Düşey sınır' },
    { formula: 'v(u) = min( v_yatay ; v_düşey / |sin θ| )', where: '|sin θ|: yolun düşey payı, |Δh| / √(Δx² + Δh²). Uçuş kartı en çok 1,2 m/s ile alçalır.' },
    { table: { head: ['Sabit hız (m/s)', 'ölçülen ortalama sapma'], rows: Object.entries(EG.o.hiz).sort((a, b) => a[0] - b[0]).map(([v, e]) => [fmt(Number(v), 1), `${fmt(e)} m`]) } },
    { box: 'mistake', text: 'u’yu saniye sanmak, düşey sınırı ortalama hızla denetlemek, `bekle(50)` ile formüldeki 0,05’i birbirinden bağımsız değiştirmek.' },
    { recap: ['Aynı eğri istenen her hızla gezilebilir; şekli u, hızı du/dt belirler.', 'Uzun pozlamada parlaklık hızla ters orantılıdır.', 'Sınır her noktada ayrı denetlenir.'] },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Bir kalbi neden `h = f(x)` biçiminde tek bir işlevle yazamazsın? Parametre bu sorunu nasıl çözer?',
      solution: ['Bir işlev her x için tek bir h verir. Kalbin ortasından düşey bir çizgi çekersen kenarı en az iki yerde keser: aynı x’te iki farklı h vardır.', 'Parametreyle her nokta kendi u değerini alır. Üst kenar ile alt kenar aynı x’te olsa bile u’ları farklıdır; x(u) ve h(u) ayrı ayrı tek değerlidir.'],
      answer: 'Aynı x’te birden çok h vardır; u her noktaya ayrı adres verir.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Drone ${EG.c.r} m yarıçaplı bir çemberi ${EG.c.v} m/s sabit hızla çizecek: x = 6·cos u, y = 6·sin u. du/dt kaç olmalı? Bir tur kaç saniye sürer?`,
      solution: ['Çemberde |r′(u)| yarıçapa eşittir: 6 m.', `du/dt = 3 / 6 = ${fmt(EG.c.du, 1)} /s.`, `Tur: 2π / 0,5 = ${fmt(EG.c.T, 1)} s.`],
      answer: `${fmt(EG.c.du, 1)} /s; ${fmt(EG.c.T, 1)} s`,
      verify: [[EG.c.T, 4 * Math.PI, 1e-9]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Doğru parçası: x = 4u, h = 5 + 3u, u 0’dan 2’ye. Uzunluğu kaç metredir? **2 m/s** için du/dt ne olmalı? Düşey hız kaç m/s olur?',
      solution: ['|r′| = √(4² + 3²) = 5 m; uzunluk 5 · 2 = 10 m.', 'du/dt = 2 / 5 = 0,4 /s.', 'Düşey hız = 3 · 0,4 = 1,2 m/s: sınırın tam üstünde.'],
      answer: '10 m; 0,4 /s; 1,2 m/s',
      verify: [[hyp(4, 3) * 2, 10, 1e-9], [2 * (3 / 5), 1.2, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Kod Δu = 0,01 için dx = ${fmt(EG.n.dx, 3)} m ve dh = ${fmt(EG.n.dh, 3)} m buldu. Döngü 50 ms, istenen hız ${fmt(EG.n.v, 1)} m/s. |r′| ve bu turun Δu’su nedir?`,
      solution: [`|r′| = √(0,018² + 0,024²) / 0,01 = 0,030 / 0,01 = ${fmt(EG.n.ds, 1)} m.`, `Bu turda gidilecek yol: 1,5 · 0,05 = 0,075 m.`, `Δu = 0,075 / 3 = ${fmt(EG.n.du, 3)}.`],
      answer: `|r′| = ${fmt(EG.n.ds, 1)} m; Δu = ${fmt(EG.n.du, 3)}`,
      verify: [[EG.n.du, 0.025, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Düşey hız sınırı 1,2 m/s, yatayda seçilen üst sınır 3 m/s. Yol yatayla **20°**, **45°** ve **90°** yaparken eğri üstünde en yüksek hız ne olur?',
      solution: EG.egim.map((e) => `${e.a}°: 1,2 / sin ${e.a}° = ${fmt(1.2 / Math.sin(rad(e.a)))}${1.2 / Math.sin(rad(e.a)) > 3 ? ', 3’ten büyük → 3' : ''} m/s.`),
      answer: EG.egim.map((e) => `${e.a}°: ${fmt(e.v)} m/s`).join('; '),
      verify: [[EG.egim[1].v, 1.2 * Math.SQRT2, 1e-9], [EG.egim[0].v, 3, 1e-9], [EG.egim[2].v, 1.2, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Sekiz rakamı: x = 5·sin u, h = 10 + 3·sin 2u. Drone ortadan (u = 0) geçerken |r′|, |sin θ| ve düşey sınıra (1,2 m/s) göre izin verilen hız nedir?',
      given: ['x′ = 5·cos u, h′ = 6·cos 2u'],
      solution: ['u = 0: x′ = 5, h′ = 6.', `|r′| = √(25 + 36) = ${fmt(EG.s8.r)} m.`, `|sin θ| = 6 / ${fmt(EG.s8.r)} = ${fmt(EG.s8.sin)}.`, `v ≤ 1,2 / ${fmt(EG.s8.sin)} = ${fmt(EG.s8.v)} m/s.`],
      answer: `${fmt(EG.s8.r)} m; ${fmt(EG.s8.sin)}; ${fmt(EG.s8.v)} m/s`,
      verify: [[EG.s8.v, (1.2 * Math.sqrt(61)) / 6, 1e-9]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Drone eğrinin yarıçapı ${fmt(EG.k.R, 1)} m olan bir köşesini ${EG.k.v} m/s ile dönmek istiyor. Gereken merkezcil ivme ve yaklaşık yatış açısı nedir? İvme ${EG.k.alim} m/s²’yi geçmesin istenirse köşe hızı en çok ne olur?`,
      given: ['a = v²/R', 'yatay düzlemde dönüş: tan φ = a/g'],
      solution: [`a = 2² / 0,5 = ${fmt(EG.k.a, 0)} m/s².`, `φ = arctan(8 / 9,81) = ${fmt(EG.k.eg, 0)}°.`, `v = √(4 · 0,5) = ${fmt(EG.k.v2)} m/s.`, 'Yarıçap sıfıra giderken (tam köşe) izin verilen hız da sıfıra gider: keskin uçta durmak gerekir.'],
      answer: `${fmt(EG.k.a, 0)} m/s², ≈ ${fmt(EG.k.eg, 0)}°; en çok ${fmt(EG.k.v2)} m/s`,
      verify: [[EG.k.a, 8, 1e-9], [EG.k.v2, Math.SQRT2, 1e-9]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Sabit hızla gezilen kapalı bir eğride tur süresinin, eğrinin hangi parametreyle yazıldığına bağlı olmadığını göster.',
      hint: 'dt = |r′(u)|·du / v yaz ve topla.',
      solution: ['v = |r′(u)| · du/dt → dt = |r′(u)|·du / v.', 'Tur boyunca topla: T = (1/v) · ∫ |r′(u)| du.', '|r′(u)|·du küçük bir parçanın yoludur; hepsinin toplamı eğrinin uzunluğu L’dir. Bu yüzden T = L / v.', 'Başka bir parametre (ör. u yerine w = 2u) |r′|’yi yarıya indirir, w aralığını iki katına çıkarır; toplam yine L’dir.', 'Kalpte: 32,7 / 1,1 = 29,7 s, ölçülen 29,9 s.'],
      answer: 'T = L/v; yalnız uzunluk ve hız kalır.',
    },
    {
      kind: 'kod', diff: 2,
      q: '`float uAdimi(float u, float v)` işlevini yaz: eğri üstünde v m/s gitmek için 50 ms’lik turda u’nun ne kadar artması gerektiğini döndürsün. `egriX(u)` ve `egriH(u)` hazır. Keskin uçlarda sıçramayı önle.',
      solution: ['Kayma: `float dx = egriX(u + 0.01) - egriX(u); float dh = egriH(u + 0.01) - egriH(u);`', 'Türev: `float ds = sqrt(dx * dx + dh * dh) / 0.01;`', 'Adım: `return v * 0.05 / max(ds, 0.6);`', '`max` olmazsa ds’nin sıfıra indiği uçta bölüm çok büyür ve u eğrinin bir parçasını atlar.'],
      answer: 'v · 0,05 / max(|r′|, 0,6)',
    },
    {
      kind: 'kod', diff: 3,
      q: 'Hız planı değişken olunca uzun pozlamada yavaş gidilen yerler parlak çıkıyor. En yüksek hız 2 m/s. Çizginin her yerde eşit parlak görünmesi için LED’i ayarlayan satırı yaz ve gerekçesini ver.',
      hint: 'Bir noktaya düşen ışık = parlaklık · orada geçen süre.',
      solution: ['Bir metreye düşen ışık, parlaklık / hız ile orantılıdır.', 'Bu oran sabit kalsın: parlaklık = v / 2 · en büyük değer.', '`float p = v / 2.0; isik(255 * p, 40 * p, 90 * p);`', 'Üç renk aynı oranla çarpılır, yoksa renk değişir. 1,2 m/s’de LED %60 parlaklıkta yanar.'],
      answer: '`isik(255 * v / 2.0, 40 * v / 2.0, 90 * v / 2.0);`',
    },
    {
      kind: 'yorum', diff: 2,
      q: `Sabit hızla ölçülen sapmalar: 0,8 → ${fmt(EG.o.hiz[0.8])}, 1,1 → ${fmt(EG.o.hiz[1.1])}, 1,4 → ${fmt(EG.o.hiz[1.4])}, 1,5 → ${fmt(EG.o.hiz[1.5])}, 1,7 → ${fmt(EG.o.hiz[1.7])}, 2,0 → ${fmt(EG.o.hiz['2.0'])} m. Sapma 1,4’e kadar az değişiyor, sonra hızla büyüyor. Neden?`,
      hint: 'Uçuş kartının düşey sınırları: alçalma 1,2, yükselme 1,5 m/s.',
      solution: ['Sınırın altında drone hedefin hemen arkasından gelir. Kalan 0,13–0,15 m’lik sapma, kısa bir gecikmeden ve konum hatasından oluşur; hızla az artar.', 'Dik bölümlerde düşey hız neredeyse v’ye eşittir. v, 1,2–1,5 m/s’yi geçince hedef drone’dan hızlı uzaklaşır ve aradaki fark bölüm bitene kadar **birikir**.', 'Birikme, hız fazlası · süre kadardır. Bu yüzden sapma eşikten sonra birden büyür.'],
      answer: 'Eşik düşey hız sınırıdır: altında sabit gecikme, üstünde biriken fark vardır.',
    },
    {
      kind: 'yorum', diff: 2,
      q: `Bir arkadaşın \`u += 0.01;\` yazdı. Işık ${fmt(EG.o.yavasDu.isik, 1)} s yandı ve görev ${EG.o.yavasDu.puan} puanla geçti; örnek kodda ışık ${fmt(EG.o.ornek.isik, 1)} s yanıyordu. “Türev hesabı gereksiz” diyor. Haklı mı? (|r′| kalpte 0 ile 7,8 m arasında.)`,
      solution: ['du/dt = 0,01 / 0,05 = 0,2 /s. Hız 0 ile 7,8 · 0,2 = 1,6 m/s arasında değişir. En yüksek değer yolun eğik olduğu yere denk gelir, düşey sınırı ancak zorlar: çizim bu yüzden bozulmadı.', 'Fotoğrafta fark görünür: uçlarda drone yavaşladığı için çizgi parlar, yanlarda solar. Görev parlaklığı ölçmez.', 'Kalp büyütülür ya da başka eğri seçilirse 0,01 artık uygun olmayabilir; uygun sayı her eğri için denemeyle bulunur. Türevle yazılan kodda yalnız istenen hız yazılır.'],
      answer: 'Bu eğri ve bu hız için şans eseri tutuyor; parlaklık eşit değildir ve başka eğride yeniden deneme gerekir.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Üç drone aynı anda bir yıldızın farklı kollarını çizecek. Gösteri 40 saniyeyi geçmemeli. Yolları, hız planını, drone’lar arası güvenlik uzaklığını ve sınama sırasını tasarla.',
      solution: ['Yıldız düz parçalardan oluşur: her parça için x ve h, u ile doğrusal yazılır. Köşelerde hız sıfıra iner, parça ortasında artar (yamuk hız profili).', 'Her parçanın eğiminden izin verilen hız bulunur: v = min(2 ; 1,2/|sin θ|). Süre = parça uzunlukları / hız + köşe duraklamaları; 40 s’yi aşarsa parça başka drone’a verilir.', 'Güvenlik: iki drone arasında, konum hatası ve aşım toplamının birkaç katı kadar uzaklık seç (RTK ile 0,3 m sapma varsa en az 2 m). Yolları aynı zaman ekseninde yan yana koy, her 0,1 s’de uzaklığı hesapla.', 'Çakışma varsa drone’lardan birinin başlangıcını birkaç saniye geciktir ya da uçuş düzlemini bir metre öne al.', 'Sınama: önce hesapla en küçük uzaklık, sonra simülasyon, sonra tek drone ile gerçek uçuş, en son üçü birlikte. Bir drone konumunu kaybederse hepsi durup yükseklikleri ayrı olarak iner.'],
      answer: 'Düz parçalar + köşede duran hız planı + her an denetlenen uzaklık + tek tek artırılan sınama.',
    },
  ],
};

// ------------------------------------------------------------------ 21.20 GPS'siz uçuş
const GZ = (() => {
  const o = OLC21.kanyon;
  const ort = { sag: 1.7, sol: 3.5, K: 0.8 };
  ort.e = (ort.sag - ort.sol) / 2;
  ort.cmd = ort.K * ort.e;
  const kay = { b: 0.08, K: 0.4 };
  kay.e = kay.b / kay.K;
  kay.t = 1 / kay.K;
  const dv = [1, 2, 4].map((v) => ({ v, g: v * 0.45, f: (v * v) / 4.8, d: durus21(v) }));
  const psi = 15;
  const ca = { sag: Math.min(4, 2 / Math.sin(rad(40 + psi))), sol: Math.min(4, 2 / Math.sin(rad(40 - psi))) };
  ca.w = 22 * (ca.sag - ca.sol);
  const akis = { h: 2.5, px: 14, dt: 0.02, f: 400 };
  akis.v = (akis.px / akis.f) * akis.h / akis.dt;
  const doner = { w: 30, v: 1.6 };
  doner.R = doner.v / rad(doner.w);
  return { o, ort, kay, dv, psi, ca, akis, doner };
})();

const L_GPSSIZ = {
  id: 'l21-gpssiz',
  intro: [
    { h: 'Konum yoksa hız komutu' },
    { p: 'GPS en az dört uydu ister; kanyonda, tünelde ve bina içinde yeterli uydu görünmez. Drone hızını optik akıştan ve ivmeölçerden kestirir, `hizVer()` ile bir hızı tutar. Hızdaki küçük hata zamanla toplanır: **konum hatası = hız hatası × süre**. Duvar ölçümü bu birikmeyi durdurur.' },
    { formula: 'yan = K · e,   e = (sağ − sol) / 2        kalan uzaklık = hız hatası / K        zaman sabiti = 1 / K', where: 'e: ortadan uzaklık (m), K: 1/s. Artı değer sağa kaydırır.' },
    { h: 'Görüş ve hız' },
    { formula: 'd = v · t_g + v² / (2·a)', where: 'Simülatörde ölçülen: t_g = 0,45 s, a = 2,4 m/s². Duruş yolu, sensörün menzilinden kısa olmalıdır.' },
    { table: { head: ['Hız (m/s)', 'formül', 'ölçülen duruş yolu'], rows: Object.entries(GZ.o.fren).sort((a, b) => a[0] - b[0]).map(([v, d]) => [fmt(Number(v), 1), `${fmt(durus21(Number(v)))} m`, `${fmt(d)} m`]) } },
    { p: 'Beş ışın üç karar verir: yanlar (90°) yana kaymayı, çaprazlar (40°) dönüşü, ön ışın ileri hızı belirler.' },
    { box: 'mistake', text: 'Sıfır hız komutunu “yerinde kal” sanmak, menzil sonundaki 4 m’yi duvar sanmak, işareti ters yazmak, döngüye uzun bekleme koymak.' },
    { recap: ['Hız komutu yeni komuta kadar sürer.', 'K büyürse kalan uzaklık küçülür, salınım riski artar.', 'Gördüğün yerin içinde durabilmelisin.'] },
  ],
  questions: [
    {
      kind: 'hesap', diff: 1,
      q: 'Sağ duvar **1,7 m**, sol duvar **3,5 m**. `K_YAN = 0.8`. Yana kayma komutu kaç m/s’dir, hangi yönedir? Kod komutu ±0,8 ile sınırlıyor; sınır etkiler mi?',
      solution: [`e = (1,7 − 3,5) / 2 = ${fmt(GZ.ort.e, 1)} m.`, `Komut = 0,8 · (${fmt(GZ.ort.e, 1)}) = ${fmt(GZ.ort.cmd)} m/s. Eksi: sola.`, 'Büyüklüğü 0,72, sınırın altında; olduğu gibi uygulanır.'],
      answer: `${fmt(Math.abs(GZ.ort.cmd))} m/s sola; sınır etkilemez`,
      verify: [[GZ.ort.cmd, -0.72, 1e-9]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Bir drone tünelde 90 saniye uçuyor. Hız ölçümünde ileri yönde **0,04 m/s**, yana **0,02 m/s** sabit hata var ve hiçbir düzeltme yok. Tünelin sonunda konum hatası (toplam uzaklık olarak) nedir?',
      solution: ['İleri: 0,04 · 90 = 3,6 m. Yana: 0,02 · 90 = 1,8 m.', `Toplam: √(3,6² + 1,8²) = ${fmt(hyp(3.6, 1.8))} m.`],
      answer: `${fmt(hyp(3.6, 1.8), 1)} m`,
      verify: [[hyp(3.6, 1.8), 90 * hyp(0.04, 0.02), 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Hız hatası **${fmt(GZ.kay.b)} m/s**, \`K_YAN = 0.4\`. Drone ortadan ne kadar uzakta dengelenir? Bu uzaklığı 5 cm’ye indirmek için K kaç olmalı?`,
      solution: [`e = 0,08 / 0,4 = ${fmt(GZ.kay.e)} m.`, '0,05 = 0,08 / K → K = 1,6 1/s.', 'Bu değer tepki gecikmesi (0,45 s) ile sınanmalıdır; çok büyük K salınım yapar.'],
      answer: `${fmt(GZ.kay.e)} m; K = 1,6`,
      verify: [[GZ.kay.e, 0.2, 1e-9], [0.08 / 1.6, 0.05, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Tepki gecikmesi 0,45 s, yavaşlama 2,4 m/s². **1**, **2** ve **4 m/s** için gecikme yolunu, fren yolunu ve toplamı bul. Hangi hızlarda drone 4 m’lik görüş içinde durabilir?',
      solution: GZ.dv.map((q) => `${q.v} m/s: ${fmt(q.g)} + ${fmt(q.f)} = ${fmt(q.d)} m.`).concat('1 ve 2 m/s’de durur. 4 m/s’de 5,13 m gerekir, duramaz.'),
      answer: `${GZ.dv.map((q) => `${fmt(q.d)} m`).join('; ')}; 4 m/s’de duramaz`,
      verify: [[GZ.dv[1].d, 0.9 + 4 / 4.8, 1e-9], [GZ.dv[2].d, GZ.o.fren[4], 0.05]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Kanyon 4 m genişliğe daralıyor (yarı genişlik 2 m). Drone ortada, burnu kanyona göre **${GZ.psi}° sağa** dönük. Menzil 4 m, \`K_DON = 22\`. Çapraz ölçümler (±40°) ve dönüş komutu nedir?`,
      given: ['Işının duvarla açısı α ise uzunluk = yarı genişlik / sin α'],
      solution: [`Sağ çapraz duvarla 40 + 15 = 55° yapar: 2 / sin 55° = ${fmt(GZ.ca.sag)} m.`, `Sol çapraz 25° yapar: 2 / sin 25° = ${fmt(2 / Math.sin(rad(25)))} m → menzil 4 m, okunan 4,00 m.`, `Dönüş = 22 · (${fmt(GZ.ca.sag)} − 4,00) = ${fmt(GZ.ca.w, 1)} °/s. Eksi: sola.`],
      answer: `Sağ ${fmt(GZ.ca.sag)} m, sol 4,00 m; ${fmt(-GZ.ca.w, 0)} °/s sola`,
      verify: [[GZ.ca.w, 22 * (2 / Math.cos(rad(35)) - 4), 1e-6]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Optik akış kamerası 2,5 m yükseklikte. Zemindeki desen ${GZ.akis.dt * 1000} ms’de **${GZ.akis.px} piksel** kaydı; odak uzaklığı ${GZ.akis.f} piksel. Hız kaç m/s? Yükseklik aslında 2,75 m olsaydı aynı ölçüm hangi hızı gösterirdi?`,
      given: ['yerdeki kayma = (piksel / odak) · yükseklik'],
      solution: [`Yerdeki kayma: 14 / 400 · 2,5 = 0,0875 m.`, `v = 0,0875 / 0,02 = ${fmt(GZ.akis.v)} m/s.`, `2,75 m’de: 14 / 400 · 2,75 / 0,02 = ${fmt(GZ.akis.v * 1.1)} m/s. Yükseklik %10 yanlışsa hız da %10 yanlış olur.`],
      answer: `${fmt(GZ.akis.v)} m/s; ${fmt(GZ.akis.v * 1.1)} m/s`,
      verify: [[GZ.akis.v, (14 * 2.5) / (400 * 0.02), 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone **${fmt(GZ.doner.v, 1)} m/s** ileri giderken **${GZ.doner.w} °/s** dönüyor. Yolun yarıçapı kaç metredir? 90° dönüş kaç saniye sürer? Aynı yarıçapı 2,6 m/s ile dönmek için dönüş hızı ne olmalı?`,
      given: ['R = v / ω (ω radyan/s)'],
      solution: [`ω = 30 · π / 180 = ${fmt(rad(30), 3)} rad/s; R = 1,6 / ${fmt(rad(30), 3)} = ${fmt(GZ.doner.R)} m.`, '90 / 30 = 3 s.', `ω = 2,6 / ${fmt(GZ.doner.R)} rad/s = ${fmt((30 * 2.6) / 1.6, 1)} °/s. Hız arttıkça dönüş de aynı oranda hızlanmalıdır.`],
      answer: `R = ${fmt(GZ.doner.R, 1)} m; 3 s; ${fmt((30 * 2.6) / 1.6, 0)} °/s`,
      verify: [[deg(2.6 / GZ.doner.R), 48.75, 0.001]],
    },
    {
      kind: 'kavram', diff: 1,
      q: 'Kod kilitlense ya da döngüde yanlışlıkla `bekle(5000)` kalsa, `git()` kullanan görevle `hizVer()` kullanan görev arasında ne fark olur?',
      solution: ['`git()` bir nokta ister: drone oraya varır ve asılı kalır. Kod sussa da uçuş kartı noktayı tutar.', '`hizVer()` bir hız ister ve yeni komuta kadar sürer. 5 saniye boyunca drone eski hızla gider; 1,6 m/s’de 8 m eder ve kanyonda duvara çarpar.', 'Gerçek uçuş kartlarında bu yüzden zaman aşımı bulunur: yarım saniye kadar yeni hız komutu gelmezse drone durur.'],
      answer: 'git() güvenli bir durakta biter; hizVer() son hızla sürer, bu yüzden zaman aşımı gerekir.',
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Bir öğrenci `K_YAN = 4` ile denedi. Drone ortaya hızla geldi, sonra ortanın iki yanında 20 cm kadar gidip geldi. K büyüdükçe kalan uzaklığın azalması gerekmiyor muydu? Ne oldu?',
      hint: 'Komut ile hareket arasında 0,45 s var.',
      solution: ['Kalan uzaklık formülü durağan hâl içindir: sistem sakinleşirse geçerlidir.', 'K = 4’te zaman sabiti 1/4 = 0,25 s olmalıydı; tepki gecikmesi 0,45 s bundan uzundur. Drone ortaya vardığında hâlâ eski komutu uygular ve öteki yana geçer.', 'Komut ±0,8 m/s ile sınırlı olduğu için salınım büyümeden sürer.', 'Pratik kural: 1/K, gecikmenin birkaç katı olsun. 0,45 s için K ≈ 0,6–1.'],
      answer: 'Zaman sabiti gecikmeden kısa kaldı; düzeltme geç geldiği için salınım oluştu.',
    },
    {
      kind: 'yorum', diff: 3,
      q: `Üç uçuş: sabit 1,6 m/s → ${fmt(GZ.o.ornek.t, 1)} s, en yakın ${fmt(GZ.o.ornek.yakin)} m. Sabit 3 m/s → ${fmt(GZ.o.hizli[3].t, 1)} s, ${fmt(GZ.o.hizli[3].yakin)} m. Görüşe bağlı hız → ${fmt(GZ.o.coz.t, 1)} s, ${fmt(GZ.o.coz.yakin)} m. Hangisini gerçek bir mağarada kullanırsın? Sayılarla savun.`,
      solution: [`Sabit 3 m/s en kısa süreyi verir, ama duruş yolu ${fmt(durus21(3), 1)} m’dir; 4 m’lik görüşte pay 0,8 m kalır. Beklenmeyen bir çıkıntı kaza demektir.`, `Sabit 1,6 m/s’de duruş yolu ${fmt(durus21(1.6), 1)} m’dir ve pay boldur, ama düz bölümde gereksiz yavaştır.`, 'Görüşe bağlı hız, boşluk uzunken hızlanır, kısalınca yavaşlar. Pay her yerde yaklaşık aynıdır. Menzil tozdan kısalırsa hız da kendiliğinden düşer.', 'Gerçek mağarada bu yöntem seçilir ve üst sınır düşük başlatılır (ör. 1,5 m/s).'],
      answer: 'Görüşe bağlı hız: süreyi kısaltır ve menzil değişirse kendini ayarlar.',
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Ortadan uzaklık e olsun. Drone’un gerçek yana hızı, komut ile sabit ölçüm hatası b’nin toplamıdır. Komut −K·e iken e’nin zamanla neye gittiğini ve bunun ne kadar sürdüğünü bul.',
      hint: 'e’nin değişim hızı: b − K·e. Dengede değişim sıfırdır.',
      solution: ['Değişim hızı: de/dt = b − K·e.', 'Denge: b − K·e = 0 → e_son = b / K.', 'Farka bak: y = e − b/K. O zaman dy/dt = −K·y; y üstel olarak söner: y = y₀·e^(−K·t).', 'Fark 1/K saniyede başlangıcın %37’sine, 3/K saniyede %5’ine iner.', 'K’yi büyütmek hem kalan uzaklığı küçültür hem hızlandırır. Bu sonuç komutun anında uygulandığını varsayar; gecikme eklenince büyük K salınım yapar.'],
      answer: 'e → b/K; zaman sabiti 1/K.',
    },
    {
      kind: 'kod', diff: 2,
      q: 'Kanyonda uçarken yüksekliği de kendin tut: hedef 2,5 m, düzeltme hızı en çok ±0,5 m/s. Yere uzaklık `mesafe()` ile okunur, ölçüm yoksa −1 döner. Dikey hız komutunu hesaplayan satırları yaz.',
      solution: ['Oku: `float h = mesafe();`', 'Ölçüm yoksa düzeltme yapma: `float dik = 0; if (h > 0) dik = constrain(1.0 * (2.5 - h), -0.5, 0.5);`', 'Üçüncü değere ver: `hizVer(v, yan, dik, don);`', 'Ölçüm yokken eski değeri ya da −1’i kullanmak tehlikelidir: 2,5 − (−1) = 3,5 olur ve drone tavana tırmanır.'],
      answer: '`if (h > 0) dik = constrain(2.5 - h, -0.5, 0.5);` ve hizVer’in üçüncü değeri.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Çökmüş bir binanın 1,5 m genişliğindeki koridorunda 30 m ilerleyip kamera görüntüsü getirecek küçük bir drone tasarla. Sensörleri, hızları, kontrol kurallarını ve “bir şey ters giderse” planını yaz.',
      solution: ['Boyut: pervane koruyuculu, en geniş yeri 0,4 m’yi geçmeyen gövde. Ortadayken her yanda 0,55 m kalır.', 'Sensörler: ön, iki yan, iki çapraz ToF; alta ToF ve optik akış; tavana bakan bir ToF. Karanlıkta optik akış için LED aydınlatma.', 'Hız: pay küçük olduğu için üst sınır 0,8 m/s. Duruş yolu 0,8 · 0,45 + 0,8²/4,8 = 0,49 m. Alt sınır 0,2 m/s.', 'Kontrol: yan = K·e (K ≈ 0,8), dönüş çapraz farkından, yükseklik yer ve tavan ölçümünün ortasından.', 'Süre: 30 m gidiş ve dönüş 0,8 m/s ile 75 s; pil bunun en az üç katı seçilir.', 'Ters giden durumlar: komut 0,5 s gelmezse dur; ölçüm kaybolursa dur ve geri çekil; pil dönüş için gerekenin iki katına inince geri dön; telsiz kesilirse girdiği yoldan kayıtlı komutları tersine uygulamak yerine yavaşça in ve yerini bildir.'],
      answer: 'Koruyuculu küçük gövde, altı–yedi ToF + optik akış, en çok 0,8 m/s, zaman aşımı ve pil payı.',
    },
  ],
};

// ------------------------------------------------------------------ 21.21 Güvenlik ve kurallar
const KU = (() => {
  const o = OLC21.yasak;
  const s = { h: 40 };
  s.v = Math.sqrt(2 * G * s.h);
  const k = { m: 0.25, cda: 0.012 };
  k.v = vSon21(k);
  k.E = 0.5 * k.m * k.v ** 2;
  const p = { m: 1.4, E: 20 };
  p.v = Math.sqrt((2 * p.E) / p.m);
  p.cda = (2 * p.m * G) / (1.225 * p.v ** 2);
  p.R = Math.sqrt(p.cda / 1.3 / Math.PI);
  const g = { w: 0.3, d: 250 };
  g.a = (g.w / g.d) * 3438;
  g.d6 = (g.w * 3438) / 6;
  const r = { d: 600, v: 12, w: 4 };
  r.git = r.d / (r.v + r.w);
  r.don = r.d / (r.v - r.w);
  const b = { mah: 5000, A: 18, kul: 0.75 };
  b.t = ((b.mah / 1000) * b.kul * 60) / b.A;
  const py = { gps: 1.2, v: 5 };
  py.dur = durus21(py.v);
  return { o, s, k, p, g, r, b, py };
})();

const L_KURAL = {
  id: 'l21-kural',
  intro: [
    { box: 'warn', title: 'Kurallar değişir', text: 'Gerçek uçuştan önce SHGM’nin güncel talimatını ve İHATTYS haritasını kontrol et. Buradaki sorular fizik ve güvenlik alışkanlığı üzerinedir; yasal sınır sormaz.' },
    { h: 'Düşen drone' },
    { formula: 'v = √(2gh) (hava yok)     v_son = √(2mg / (ρ·C_d·A))     v(h) = v_son·√(1 − e^(−2gh/v_son²))     E = ½·m·v²', where: 'ρ = 1,225 kg/m³. Hava direnci ağırlığa eşit olunca hız artmaz.' },
    { table: { head: ['Yükseklik', 'hava olmasaydı', '5" drone, ölçülen', 'F450, ölçülen'], rows: [10, 20, 30].map((h) => [`${h} m`, `${fmt(Math.sqrt(2 * G * h), 1)} m/s`, `${fmt(KU.o.dusus.fs5[h], 1)} m/s`, `${fmt(KU.o.dusus.f450[h], 1)} m/s`]) } },
    { h: 'Göz, rüzgâr, pay' },
    { formula: 'açı (′) = genişlik / uzaklık · 3438      t_dönüş = d / (v − w)      pay > konum hatası + taşma', where: 'Göz en iyi durumda 1′ ayrıntı seçer; yönü seçmek için birkaç kat fazlası gerekir.' },
    { p: '**Uçuş öncesi denetim** iki bölümdür: kodun ölçebildikleri (pil, rüzgâr, konum, yasak bölge) ve yalnız senin görebildiklerin (pervane, gövde, insanlar, izin). Her koşul tek başına “kalkma” diyebilmelidir.' },
    { box: 'mistake', text: 'Sınırın tam kenarından plan yapmak, dönüş süresini gidişle aynı sanmak, denetimin ret yolunu hiç sınamamak.' },
    { recap: ['Hızın çoğu ilk 20 metrede kazanılır.', 'Enerji kütleyle doğru orantılıdır.', 'Karşı rüzgâr dönüşü uzatır.', 'Kuralın kaynağı videolar değil, SHGM’dir.'] },
  ],
  questions: [
    {
      kind: 'hesap', diff: 1,
      q: `Hava direncini yok say. **${KU.s.h} m**’den düşen drone yere kaç m/s ve kaç km/h ile çarpar?`,
      solution: [`v = √(2 · 9,81 · 40) = √784,8 = ${fmt(KU.s.v, 1)} m/s.`, `${fmt(KU.s.v, 1)} · 3,6 = ${fmt(KU.s.v * 3.6, 0)} km/h.`, 'Gerçekte hava direnci bu değeri düşürür; bu hesap üst sınırdır.'],
      answer: `${fmt(KU.s.v, 1)} m/s; ${fmt(KU.s.v * 3.6, 0)} km/h`,
      verify: [[KU.s.v ** 2 / (2 * G), 40, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Kütlesi **0,25 kg**, sürükleme alanı C_d·A = **0,012 m²** olan bir drone’un son hızı ve son hızda çarpma enerjisi nedir?`,
      given: ['ρ = 1,225 kg/m³', 'g = 9,81 m/s²'],
      solution: [`v_son = √(2 · 0,25 · 9,81 / (1,225 · 0,012)) = ${fmt(KU.k.v, 1)} m/s.`, `E = 0,5 · 0,25 · ${fmt(KU.k.v, 1)}² = ${fmt(KU.k.E, 0)} J.`, 'Küçük ve toplu gövde hızlı düşer: hafiflik tek başına güvenlik demek değildir.'],
      answer: `${fmt(KU.k.v, 1)} m/s; ${fmt(KU.k.E, 0)} J`,
      verify: [[KU.k.E, (KU.k.m ** 2 * G) / (1.225 * KU.k.cda), 1e-6]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `**1,4 kg**’lık bir drone’a paraşüt takılacak. Çarpma enerjisi **20 J**’ü geçmesin. İniş hızı en çok kaç m/s olmalı, paraşütün yarıçapı en az kaç cm olmalı?`,
      given: ['paraşüt için C_d = 1,3', 'ρ = 1,225 kg/m³'],
      solution: [`v = √(2 · 20 / 1,4) = ${fmt(KU.p.v)} m/s.`, `Dengede ½·ρ·C_d·A·v² = m·g → C_d·A = 2 · 1,4 · 9,81 / (1,225 · ${fmt(KU.p.v)}²) = ${fmt(KU.p.cda)} m².`, `A = ${fmt(KU.p.cda)} / 1,3 = ${fmt(KU.p.cda / 1.3)} m²; r = √(A / π) = ${fmt(KU.p.R)} m.`],
      answer: `${fmt(KU.p.v, 1)} m/s; yaklaşık ${fmt(KU.p.R * 100, 0)} cm`,
      verify: [[0.5 * KU.p.m * vSon21({ m: KU.p.m, cda: 1.3 * Math.PI * KU.p.R ** 2 }) ** 2, 20, 1e-6]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Genişliği **${fmt(KU.g.w, 2)} m** olan drone **${KU.g.d} m** uzakta. Görünen açısı kaç yay dakikasıdır? Yönünü seçmek için 6′ istersen en uzak mesafe kaç metre olur?`,
      given: ['açı (′) = genişlik / uzaklık · 3438'],
      solution: [`0,30 / 250 · 3438 = ${fmt(KU.g.a, 1)}′.`, `d = 0,30 · 3438 / 6 = ${fmt(KU.g.d6, 0)} m.`, '250 m’de drone görünür, ama burnunun yönü seçilemez.'],
      answer: `${fmt(KU.g.a, 1)}′; ${fmt(KU.g.d6, 0)} m`,
      verify: [[KU.g.a, deg(Math.atan(0.3 / 250)) * 60, 0.01]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Drone havaya göre **${KU.r.v} m/s** uçuyor, rüzgâr **${KU.r.w} m/s**. ${KU.r.d} m’lik gidiş rüzgâr yönünde. Gidiş ve dönüş kaç saniye sürer? Toplam süre rüzgârsız havadakinden kısa mı, uzun mu?`,
      solution: [`Gidiş: 600 / 16 = ${fmt(KU.r.git, 1)} s. Dönüş: 600 / 8 = ${fmt(KU.r.don, 1)} s.`, `Toplam ${fmt(KU.r.git + KU.r.don, 1)} s; rüzgârsız 1200 / 12 = 100 s.`, 'Kazanç ile kayıp eşit değildir, çünkü yavaş bölümde daha uzun süre kalırsın.'],
      answer: `${fmt(KU.r.git, 1)} s ve ${fmt(KU.r.don, 0)} s; toplam ${fmt(KU.r.git + KU.r.don, 1)} s, rüzgârsızdan uzun`,
      verify: [[KU.r.git + KU.r.don, (2 * 600 * 12) / (12 ** 2 - 4 ** 2), 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Pil **${KU.b.mah} mAh**, drone ortalama **${KU.b.A} A** çekiyor. Pilin %75’ini kullanacaksın. Kaç dakika uçabilirsin? Dönüş 75 s sürecekse kalkıştan en geç kaçıncı dakikada dönmelisin?`,
      solution: [`Kullanılabilir: 5000 · 0,75 = 3750 mAh = 3,75 Ah.`, `Süre: 3,75 / 18 · 60 = ${fmt(KU.b.t, 1)} dk.`, `Dönüş 75 s = 1,25 dk: ${fmt(KU.b.t, 1)} − 1,25 = ${fmt(KU.b.t - 1.25, 2)} dk.`],
      answer: `${fmt(KU.b.t, 1)} dk; en geç ${fmt(KU.b.t - 1.25, 1)}. dakikada`,
      verify: [[(18 * KU.b.t) / 60, 3.75, 1e-9]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Drone yasak bölgenin sınırına dik uçarken **${KU.py.v} m/s** ile gidiyor ve sınıra yaklaşınca durma komutu veriliyor. Tepki 0,45 s, yavaşlama 2,4 m/s², konum hatası **${fmt(KU.py.gps, 1)} m**. Durma komutu sınırdan en az kaç metre önce verilmeli?`,
      solution: [`Duruş yolu: 5 · 0,45 + 5² / (2 · 2,4) = 2,25 + ${fmt(25 / 4.8)} = ${fmt(KU.py.dur)} m.`, `Konum hatası eklenir: ${fmt(KU.py.dur)} + 1,2 = ${fmt(KU.py.dur + KU.py.gps)} m.`, 'Hız iki katına çıkarsa fren bölümü dört katına çıkar; sanal çit hıza göre genişletilmelidir.'],
      answer: `en az ${fmt(KU.py.dur + KU.py.gps, 1)} m`,
      verify: [[KU.py.dur, 2.25 + 5.208333, 1e-4]],
    },
    {
      kind: 'kavram', diff: 1,
      q: 'Uçuş öncesi denetim kodunda ret yolunu (KALKMA) neden bilerek sınarsın? “Zaten çalışıyor” demek neden yetmez?',
      solution: ['Koşullar her zaman uygunsa kod hep HAZIR yazar. Koşul ters yazılmış olsa bile (küçük yerine büyük) bunu fark etmezsin ya da çok geç fark edersin.', 'Ret yolu ancak ret gerektiren bir durum yaratılınca denenir: sınırı 101 yapmak bu durumu güvenle, yerde yaratır.', 'Yangın alarmının deneme düğmesi de aynı nedenle vardır.'],
      answer: 'Hiç çalışmamış bir koruma, var sayılamaz; ret durumu yerde yaratılıp denenir.',
    },
    {
      kind: 'kavram', diff: 1,
      q: 'Bir rehberde “en çok şu kadar metreye çıkabilirsin” yazıyor, tarihi yok. Bu sayıyı uçuş planına yazmadan önce hangi adımları izlersin?',
      solution: ['Rehberin hangi talimata ve hangi tarihe dayandığını ara; yoksa ona güvenme.', 'SHGM’nin sitesinde yürürlükteki talimatı bul ve ilgili maddeyi oku.', 'Uçacağın yer için İHATTYS haritasına ve o günkü geçici kısıtlamalara bak.', 'Emin olamazsan uçma ya da SHGM’ye sor. Sayının kaynağını ve baktığın tarihi planına not et.'],
      answer: 'Kaynağı ve tarihi bul, SHGM talimatından ve haritadan doğrula, emin değilsen uçma.',
    },
    {
      kind: 'yorum', diff: 2,
      q: `30 m’den düşen 0,56 kg’lık 5" drone ${fmt(KU.o.dusus.fs5[30], 1)} m/s, 0,87 kg’lık F450 ${fmt(KU.o.dusus.f450[30], 1)} m/s ile çarptı. Ağır olan neden yavaş düştü? Enerjileri karşılaştır ve hangisinin daha tehlikeli olduğunu tartış.`,
      given: ['C_d·A: 5" için 0,032 m², F450 için 0,09 m²'],
      solution: ['Son hız √(m / (C_d·A)) ile orantılıdır. F450 1,55 kat ağır, ama sürükleme alanı 2,8 kat büyük; oran küçülür, son hız düşer.', `Enerji: 0,5 · 0,56 · 15,7² = ${fmt(0.5 * 0.56 * 15.7 ** 2, 0)} J; 0,5 · 0,87 · 12,3² = ${fmt(0.5 * 0.87 * 12.3 ** 2, 0)} J. Neredeyse eşit.`, 'Enerji eşitse, küçük ve sert olan enerjiyi daha küçük bir alana verir. İkisi de insan için tehlikelidir. “Yavaş düşüyor” ya da “hafif” demek yetmez, ikisine birlikte bakılır.'],
      answer: 'F450’nin sürükleme alanı kütlesinden daha çok büyümüş; enerjiler yaklaşık eşit, ikisi de tehlikeli.',
      verify: [[0.5 * 0.56 * 15.7 ** 2, 69, 0.5], [0.5 * 0.87 * 12.3 ** 2, 65.8, 0.5]],
    },
    {
      kind: 'yorum', diff: 2,
      q: `Yasak bölge görevinde üç pay denendi: 1,5 m → yol ${fmt(KU.o.pay[1.5].yol, 1)} m, bölgeye en yakın ${fmt(KU.o.pay[1.5].yakin, 1)} m; 3 m → ${fmt(KU.o.pay['3.0'].yol, 1)} m, ${fmt(KU.o.pay['3.0'].yakin, 1)} m; 4 m → ${fmt(KU.o.pay['4.0'].yol, 1)} m, ${fmt(KU.o.pay['4.0'].yakin, 1)} m. Hangi payı seçersin? 4 m’de ne oldu?`,
      solution: ['3 m: yol 1,5 m payla neredeyse aynı, ama bölgeye uzaklık iki kat. Güvenlik burada bedavadır.', '4 m payda, hastane ile öteki bölgeler arasındaki geçit iki yandan daralıp kapandı. Planlayıcı uzun çevre yolunu buldu.', 'Uzun yol daha çok pil ve havada daha uzun süre demektir; o da bir risktir. Pay artınca yolun nerede birden uzadığına bakmak, seçimi kolaylaştırır.'],
      answer: '3 m. 4 m’de geçit kapanır ve yol 40 m uzar.',
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Son hız formülünü kuvvet dengesinden çıkar. Sonra kütlesi ve bütün boyları k katına büyütülen bir drone’un (kütle k³, alan k²) son hızının ve son hızdaki enerjisinin nasıl değiştiğini bul.',
      hint: 'Son hızda ivme sıfırdır.',
      solution: ['Denge: m·g = ½·ρ·C_d·A·v² → v_son = √(2·m·g / (ρ·C_d·A)).', 'Ölçek: m → k³·m, A → k²·A. v_son → √(k³ / k²) = √k katı.', 'Enerji: ½·m·v² → k³ · k = k⁴ katı.', 'İki kat büyük bir drone yalnız 1,4 kat hızlı düşer, ama 16 kat enerji taşır.'],
      answer: 'v_son √k katına, enerji k⁴ katına çıkar.',
    },
    {
      kind: 'kod', diff: 2,
      q: 'Uçuş sırasında her ara noktada çağrılacak `bool donmeliyim(float uzaklik)` işlevini yaz. Drone 4 m/s uçuyor, dakikada pilin %8’ini harcıyor, eve en az %25 ile inmek istiyorsun. Rüzgâr payı olarak süreyi 1,5 ile çarp.',
      solution: ['Dönüş süresi: `float dk = 1.5 * uzaklik / 4.0 / 60.0;`', 'Gerekli pil: `float gerekli = 25 + 8 * dk;`', 'Karar: `return pil() <= gerekli;`', 'Örnek: 200 m için dk = 1,25, gerekli = %35. Pil %35’e inince işlev `true` döner ve `eveDon()` çağrılır.'],
      answer: '`return pil() <= 25 + 8 * (1.5 * uzaklik / 4.0 / 60.0);`',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Okul bahçesinde 10 dakikalık bir drone gösterisi yapmak istiyorsunuz. İzin, yer, seyirci, pil, hava ve acil durum başlıklarında bir güvenlik planı hazırla. Her başlıkta ölçülebilir bir koşul ve koşul sağlanmazsa ne yapılacağını yaz.',
      solution: ['İzin: uçuş yeri İHATTYS’de kontrol edilir, gereken bildirim ve okul yönetiminin yazılı onayı alınır. Yoksa gösteri simülatörde yapılır.', 'Yer ve seyirci: uçuş alanı iple çevrilir. Seyirci ile arasındaki uzaklık, drone’un duruş yolu ve düşerken sürüklenebileceği uzaklık hesaplanıp en az iki katı seçilir. İpi biri geçerse drone olduğu yerde alçalıp iner.', 'Yükseklik: 5–10 m. 10 m’de bile çarpma hızı 12 m/s’ye yakındır, bu yüzden seyircinin üstünden asla geçilmez.', 'Pil: dolu iki pil, uçuş başına en çok %60 kullanım; uçuşlar beşer dakikaya bölünür.', 'Hava: rüzgâr 5 m/s’yi geçerse ya da yağmur varsa ertelenir. Kararı kimin vereceği önceden bellidir.', 'Acil durum: kumandanın yanında ikinci bir gözcü, yangın kumu, ilk yardım çantası. Motor durdurma düğmesi kalkıştan önce yerde denenir.'],
      answer: 'Her başlığa bir sayı ve bir “olmazsa” kararı: izin yoksa simülatör, ip geçilirse iniş, rüzgâr 5 m/s üstünde erteleme…',
    },
  ],
};

// ------------------------------------------------------------------ 21.15 Motor mikseri
const MS = (() => {
  const M = MXP.M;
  const coz = (gaz, y, p, s) => M.map((r) => gaz + r[0] * y + r[1] * p + r[2] * s);
  const kay = (gaz, y, p, s) => {
    const d = coz(0, y, p, s);
    const [hi, lo] = [Math.max(...d), Math.min(...d)];
    const k = hi - lo > 242 ? 242 / (hi - lo) : 1;
    let t = gaz;
    if (t + hi * k > 255) t = 255 - hi * k;
    if (t + lo * k < 13) t = 13 - lo * k;
    return { t, k, m: d.map((q) => t + q * k), kirp: coz(gaz, y, p, s).map((q) => Math.max(13, Math.min(255, q))) };
  };
  const o = OLC21.mikser.airmode;
  const kol = { L: 0.225, T: 0.8, I: 0.018 };
  kol.x = kol.L * Math.SQRT1_2;
  kol.tork = 4 * kol.T * kol.x;
  kol.a = kol.tork / kol.I;
  return { coz, kay, o, kol };
})();

const L_MIKSER = {
  id: 'l21-mikser',
  intro: [
    { h: 'Dört istekten dört motora' },
    { p: 'Pilot dört şey ister: gaz, yatış, yunuslama, sapma. Elde dört motor vardır. **Mikser** her motorun gazını bu isteklerin işaretli toplamı olarak bulur. Motorlar: M1 ön sağ, M2 arka sağ, M3 arka sol, M4 ön sol. M1 ve M3 saat yönünün tersine döner.' },
    { table: { head: ['Motor', 'Yatış (+ sağa)', 'Yunuslama (+ ileri)', 'Sapma (+ sağa)'], rows: MXP.M.map((r, i) => [`M${i + 1}`, ...r.map((q) => (q > 0 ? '+' : '−'))]) } },
    { formula: 'motor = gaz ± yatış ± yunuslama ± sapma', where: 'Her sütunda iki + ve iki − vardır: istekler toplam gazı değiştirmez.' },
    { h: 'Sınırda ne yapılır?' },
    { p: 'PWM 13 ile 255 arasında kalmalıdır. Bir motor sınırı aşıyorsa tek tek kırpma, **dört motoru birlikte kaydır**: `taban = 255 − enCok` ya da `taban = 13 − enAz`. En büyük ile en küçük fark arasındaki aralık 242’yi aşıyorsa bütün farkları aynı oranda küçült.' },
    { box: 'mistake', text: 'Bir işareti ters yazmak (drone düzelteceği yerde devrilir), motoru tek tek kırpmak (istek kaybolur), gaz kapalıyken airmode’u açık bırakmak (motorlar yerde döner).' },
    { recap: ['Yatış ve yunuslama: kaldıraç. Sapma: pervanenin tepki torku, daha zayıf.', 'Öncelik açıda, sonra yüksekliktedir.', 'Tabloyu pervanesiz ve tek pot oynatarak sına.'] },
  ],
  questions: [
    {
      kind: 'hesap', diff: 1,
      q: 'Gaz **150**, yatış **+20**, yunuslama **0**, sapma **0**. Dört motor kaç PWM alır? Toplam gaz değişti mi?',
      solution: ['Sağdakiler (M1, M2): 150 − 20 = 130. Soldakiler (M3, M4): 150 + 20 = 170.', 'Toplam 600 = 4 · 150: değişmedi.'],
      answer: 'M1 = M2 = 130, M3 = M4 = 170; toplam aynı',
      verify: [[MS.coz(150, 20, 0, 0)[0], 130, 1e-9], [MS.coz(150, 20, 0, 0).reduce((a, b) => a + b), 600, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Gaz **110**, yatış **+18**, yunuslama **−12**, sapma **+8**. Dört motoru hesapla ve toplamla denetle.',
      solution: ['M1 = 110 − 18 + 12 + 8 = 112', 'M2 = 110 − 18 − 12 − 8 = 72', 'M3 = 110 + 18 − 12 + 8 = 124', 'M4 = 110 + 18 + 12 − 8 = 132', 'Toplam 440 = 4 · 110.'],
      answer: 'M1 112, M2 72, M3 124, M4 132',
      verify: MS.coz(110, 18, -12, 8).map((v, i) => [v, [112, 72, 124, 132][i], 1e-9]),
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Motorlar **M1 = 100, M2 = 140, M3 = 180, M4 = 140** alıyor. Gaz, yatış, yunuslama ve sapma isteklerini geri bul.',
      hint: 'Her sütunu işaretleriyle topla ve 4’e böl.',
      solution: ['Gaz = (100 + 140 + 180 + 140) / 4 = 140.', 'Yatış = (−100 − 140 + 180 + 140) / 4 = 20.', 'Yunuslama = (−100 + 140 + 180 − 140) / 4 = 20.', 'Sapma = (100 − 140 + 180 − 140) / 4 = 0.', 'Bu, sütunların birbirine dik olması sayesinde çalışır.'],
      answer: 'gaz 140, yatış +20, yunuslama +20, sapma 0',
      verify: MS.coz(140, 20, 20, 0).map((v, i) => [v, [100, 140, 180, 140][i], 1e-9]),
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Gaz **235**, yatış **+45**. Kod toplu gazı kaydırıyor. Taban ve motorlar kaç olur? Tek tek kırpılsaydı sol–sağ farkı kaç kalırdı?',
      solution: ['Sol motorlar 235 + 45 = 280 ister, 255’i aşar.', 'taban = 255 − 45 = 210. Sol 255, sağ 165; fark 90.', 'Kırpılsaydı: sol 255, sağ 190; fark 65. İsteğin dörtte birinden fazlası kaybolurdu.'],
      answer: 'taban 210; 255 ve 165 (fark 90). Kırpmada fark 65',
      verify: [[MS.kay(235, 45, 0, 0).t, 210, 1e-9], [MS.kay(235, 45, 0, 0).kirp[3] - MS.kay(235, 45, 0, 0).kirp[0], 65, 1e-9]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Gaz **25**, yunuslama **+50**. En küçük PWM 13. Kod tabanı kaça çıkarır? Drone’un yüksekliği bundan nasıl etkilenir?',
      solution: ['Ön motorlar 25 − 50 = −25 ister; 13’ün altındadır.', 'taban = 13 + 50 = 63. Arka motorlar 113, ön motorlar 13.', 'Toplam gaz 4 · 25 = 100 yerine 4 · 63 = 252: drone istenenden yavaş alçalır, ama eğilebilir.'],
      answer: 'taban 63; ön 13, arka 113; daha yavaş alçalır',
      verify: [[MS.kay(25, 0, 50, 0).t, 63, 1e-9], [MS.kay(25, 0, 50, 0).m[1], 113, 1e-9]],
    },
    {
      kind: 'hesap', diff: 3,
      q: 'Üç istek birden: yatış **+90**, yunuslama **+90**, sapma **+60**; gaz **128**. Farkları bul, aralığa (13–255) sığmıyorsa ölçeği, tabanı ve motorları hesapla.',
      solution: ['Farklar: M1 = −90 − 90 + 60 = −120; M2 = −90 + 90 − 60 = −60; M3 = +240; M4 = +90 − 90 − 60 = −60.', 'Aralık 240 + 120 = 360 > 242 → ölçek 242 / 360 = 0,672.', 'Küçülmüş farklar: −80,7; −40,3; +161,3; −40,3.', 'taban = 255 − 161,3 = 93,7. Motorlar: 13, 53, 255, 53.'],
      answer: 'ölçek 0,67; taban ≈ 94; M1 13, M2 53, M3 255, M4 53',
      verify: [[MS.kay(128, 90, 90, 60).k, 0.6722, 0.001], [MS.kay(128, 90, 90, 60).m[0], 13, 1e-6], [MS.kay(128, 90, 90, 60).m[1], 53.3, 0.1], [MS.kay(128, 90, 90, 60).m[2], 255, 1e-6]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Bir F450 gövdesinde kol **225 mm**, yatış atalet momenti **${fmt(MS.kol.I, 3)} kg·m²**. Sol motorlar **0,8 N** fazla, sağ motorlar 0,8 N az itiyor. Yatış torku ve açısal ivme nedir? Durgun hâlden 0,2 saniyede kaç derece yatar?`,
      given: ['kaldıraç = kol · sin 45°', 'θ = ½·α·t²'],
      solution: [`Kaldıraç: 0,225 · 0,7071 = ${fmt(MS.kol.x, 3)} m.`, `Tork: 4 · 0,8 · ${fmt(MS.kol.x, 3)} = ${fmt(MS.kol.tork, 3)} N·m.`, `α = ${fmt(MS.kol.tork, 3)} / 0,018 = ${fmt(MS.kol.a, 1)} rad/s².`, `θ = 0,5 · ${fmt(MS.kol.a, 1)} · 0,04 = ${fmt(0.02 * MS.kol.a)} rad = ${fmt(deg(0.02 * MS.kol.a), 0)}°.`],
      answer: `${fmt(MS.kol.tork, 2)} N·m; ${fmt(MS.kol.a, 0)} rad/s²; ≈ ${fmt(deg(0.02 * MS.kol.a), 0)}°`,
      verify: [[MS.kol.tork, 0.8 * 4 * 0.1591, 0.001], [deg(0.02 * MS.kol.a), 32.4, 0.2]],
    },
    {
      kind: 'kavram', diff: 1,
      q: 'Dört pervanenin **hepsi** aynı yöne dönseydi drone’a ne olurdu? Neden ikisi bir yöne, ikisi öteki yöne döner?',
      solution: ['Her motor gövdeyi pervanenin tersine iter. Hepsi aynı yöne dönseydi dört tork toplanır ve gövde sürekli ters yöne dönerdi.', 'İki pervane bir yöne, iki pervane öteki yöne dönünce torklar birbirini götürür; drone düz durur.', 'Çapraz duran motorlar aynı yöne döner. Böylece yatış ve yunuslamada her iki yönden birer motor hızlanır ve sapma torku oluşmaz.'],
      answer: 'Gövde ters yöne sürekli dönerdi; karşılıklı yönler torkları dengeler.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Airmode varken bile kodda “gaz 5’ten küçükse motorlar 0” satırı bulunur. Bu satır silinirse yerde duran drone’a ne olur?',
      solution: ['Drone yerde biraz eğik durur; uçuş kartı bunu hata sanır ve düzeltmek için fark ister.', 'Airmode bu farkı uygulamak için tabanı yükseltir, motorlar hızlanır.', 'Drone yerde olduğu için dönemez, hata sürer, istek büyür. Drone kendi kendine zıplar ya da devrilir.', 'Bu yüzden birçok uçuş kartında airmode, drone havalandıktan ya da gaz bir kez açıldıktan sonra devreye girer.'],
      answer: 'Motorlar gaz kapalıyken döner; drone yerde devrilebilir ve yaralayabilir.',
    },
    {
      kind: 'yorum', diff: 2,
      q: `Simülatörde akro modda 90° dönme süreleri: gaz dipte airmode ile ${fmt(MS.o[0].acik)} s, airmode’suz ${fmt(MS.o[0].kapali)} s; gaz ortada ikisi de ${fmt(MS.o[0.5].acik)} s. Neden gaz ortadayken fark yok? Yarışçılar airmode’u neden ister?`,
      solution: ['Gaz ortadayken her motorun iki yana da payı vardır: biri hızlanır, öteki yavaşlar, kimse sınıra dayanmaz. Kaydıracak bir şey yoktur.', 'Gaz dipteyken yavaşlaması gereken motorlar zaten en alttadır. Airmode kapalıysa isteğin yalnız yarısı uygulanır; dönüş uzar.', 'Yarışçı bir engelin üstünden aşarken gazı keser ve o anda takla atar ya da yön düzeltir. Airmode bu anda da denetim verir.'],
      answer: 'Ortada doyma yok. Airmode, gaz kesikken de tam dönüş gücü sağlar.',
    },
    {
      kind: 'kod', diff: 2,
      q: 'Motorları tek tek kırpan kodda `enCok` ve `enAz` hesaplanmış, `float taban = gaz;` yazılmış. Farkı koruyan iki satırı yaz. Sıraları önemli mi?',
      solution: ['`if (taban + enCok > TAM) taban = TAM - enCok;`', '`if (taban + enAz < BOSTA) taban = BOSTA - enAz;`', 'Aralık sığıyorsa (enCok − enAz ≤ TAM − BOSTA) iki koşul aynı anda gerçekleşmez, sıra önemsizdir.', 'Sığmıyorsa hangi satır sondaysa o kazanır ve öteki sınır aşılır. Bu yüzden önce farklar ölçeklenir.'],
      answer: 'İki if satırı; farklar aralığa sığdığı sürece sıra önemsiz.',
    },
    {
      kind: 'kod', diff: 3,
      q: 'Artı (+) düzenindeki bir drone için tabloyu yaz: M1 önde, M2 sağda, M3 arkada, M4 solda. M1 ve M3 saat yönünün tersine döner. Sütunlar: yatış (+ sağa), yunuslama (+ ileri), sapma (+ sağa). X düzenine göre yatış neden daha zayıftır?',
      solution: ['Yatış ekseni önden arkaya geçer; M1 ve M3 eksenin üstündedir, kaldıraçları sıfırdır. Sağdaki M2 yavaşlar, soldaki M4 hızlanır.', 'Yunuslama: arkadaki M3 hızlanır, öndeki M1 yavaşlar; M2 ve M4 sıfır.', 'Sapma: M1 ve M3 +1, M2 ve M4 −1.', '`const int MIKS[4][3] = { {0, -1, 1}, {-1, 0, -1}, {0, 1, 1}, {1, 0, -1} };`', 'Kaldıraç L’dir ama yalnız iki motor çalışır: 2·L. X düzeninde dört motor L·0,707 ile çalışır: 2,83·L. X düzeni %41 daha güçlüdür.'],
      answer: '{0,−1,1}, {−1,0,−1}, {0,1,1}, {1,0,−1}; + düzeninde yalnız iki motor katkı verir.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'Yeni yaptığın drone’un mikserini ilk uçuştan önce sınamak istiyorsun. Hangi sırayla neyi denersin? Her adımda ne görürsen durursun?',
      solution: ['1. Pervaneler sökülü, pil bağlı. Her motoru tek tek düşük gazda çalıştır: numara ve yer doğru mu, dönüş yönü doğru mu? Yanlışsa iki motor kablosunu değiştir.', '2. Seri ekranda dört motorun değerini izle. Yalnız yatış çubuğunu oynat: sol iki motor artmalı. Sonra yunuslama, sonra sapma. Yanlış ikili artarsa tablo ya da pin sırası hatalıdır.', '3. Drone’u elinle (pervanesiz) sağa yatır: uçuş kartı **sağ** motorları hızlandırmalı. Tersi olursa sensör yönü yanlıştır.', '4. Gazı sonuna getir ve yatış ver: fark korunuyor mu?', '5. Pervaneleri doğru yönde tak. Drone’u bir ipe ya da ağırlığa bağla, kısa bir gaz ver; bir köşeye devrilmeye çalışırsa hemen kes.', '6. Açık alanda, insanlardan uzakta 1 m’ye kalk ve her ekseni küçük komutla dene.'],
      answer: 'Pervanesiz motor sırası → tek eksen isteği → elle eğme → doyma → bağlı deneme → 1 m uçuş.',
    },
  ],
};

// ------------------------------------------------------------------ 21.16 Sensör füzyonu
const FU = (() => {
  // bağımsız denetim: filtreyi tur tur yürütür
  const yurut = (n, { alfa, dt, hiz = () => 0, ivme = () => 0, a0 = 0 }) => {
    let a = a0;
    for (let i = 1; i <= n; i++) a = alfa * (a + hiz(i * dt) * dt) + (1 - alfa) * ivme(i * dt);
    return a;
  };
  const hata = (a, b, s, dt) => Math.hypot((b * a * dt) / (1 - a), s * Math.sqrt((1 - a) / (1 + a)));
  const enIyi = (b, s, dt) => {
    let w = 0.9;
    for (let a = 0.9; a < 0.999; a += 0.0001) if (hata(a, b, s, dt) < hata(w, b, s, dt)) w = a;
    return w;
  };
  // sallanan gövdede jiroskopsuz ortalamanın hata genliği (son turun en büyüğü)
  const gecik = (A, F, tau, dt = 0.001) => {
    let [a, m] = [0, 0];
    const k = dt / (tau + dt);
    for (let t = dt; t < 40; t += dt) {
      const g = A * Math.sin(2 * Math.PI * F * t);
      a += k * (g - a);
      if (t > 30) m = Math.max(m, Math.abs(g - a));
    }
    return m;
  };
  return { yurut, hata, enIyi, gecik, o: OLC21.fuzyon };
})();

const L_FUZYON = {
  id: 'l21-fuzyon',
  intro: [
    { h: 'İki kusurlu sensör, bir iyi açı' },
    { p: '**Jiroskop** dönüş hızını ölçer. Açı için hız toplanır; sıfırdaki küçük kayma (sapma, °/s) toplandıkça büyür. **İvmeölçer** yerçekiminin yönünden açı verir; kaymaz, ama titreşim ve hızlanma onu şaşırtır.' },
    { table: { head: ['Sensör', 'İyi yanı', 'Kusuru', 'Filtredeki işi'], rows: [['Jiroskop', 'hızlı ve pürüzsüz', 'açısı zamanla kayar', 'tahmin'], ['İvmeölçer', 'uzun sürede doğru', 'titrer, hızlanmada yanılır', 'azar azar düzeltme']] } },
    { formula: 'açı = α · (açı + hız · dt) + (1 − α) · ivme_açısı', where: 'α: jiroskoba güven (0,95–0,99). dt: turun ölçülen süresi, s.' },
    { formula: 'τ = α · dt / (1 − α)      α = τ / (τ + dt)      kalıcı hata = sapma · τ', where: 'τ: zaman sabiti. Titreşim √((1 − α)/(1 + α)) oranında küçülür.' },
    { h: 'ALFA nasıl seçilir?' },
    { p: 'α büyürse titreşim azalır, kayma hatası büyür. Döngü süresi değişince α da yeniden hesaplanır. Sapma büyükse `sapma += KI * (ivmeAci - aci) * dt;` satırı onu çalışırken öğrenir.' },
    { box: 'mistake', text: 'dt’yi sabit saymak, atan2’nin radyan verdiğini unutmak, iki sensörün eksenini ya da işaretini karıştırmak, `aci` değişkenini sıfırdan başlatıp ilk saniyeye güvenmek.' },
    { recap: ['Hızlı değişim jiroskoptan, yavaş değişim ivmeölçerden.', 'Dönüş (yaw) açısı için ivmeölçer işe yaramaz; pusula gerekir.', 'Uzun süren hızlanmada ivmeölçer yanlış yere çeker.'] },
  ],
  questions: [
    {
      kind: 'hesap', diff: 1,
      q: 'Duran bir jiroskop **0,8 °/s** gösteriyor. Yalnız jiroskopla açı hesaplayan bir robot **2 dakika** sonra kaç derece yanılır? Hata 10°’ye ne zaman ulaşır?',
      solution: ['Hata = 0,8 · 120 = 96°.', '10 / 0,8 = 12,5 s.'],
      answer: '96°; 10°’ye 12,5 saniyede',
      verify: [[FU.yurut(12000, { alfa: 1, dt: 0.01, hiz: () => 0.8 }), 96, 0.01], [FU.yurut(1250, { alfa: 1, dt: 0.01, hiz: () => 0.8 }), 10, 0.01]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Duran sensörde **ay = 0,34 g**, **az = 0,94 g** okunuyor. Yatış açısı kaç derece? Toplam ivme 1 g’ye yakın mı, neden bakıyoruz?',
      given: ['açı = atan2(ay, az)'],
      solution: ['açı = atan2(0,34; 0,94) = 19,9°.', 'Toplam = √(0,34² + 0,94²) = 1,00 g.', '1 g çıkması, sensörün yalnız yerçekimini ölçtüğünü, yani açıya güvenilebileceğini gösterir.'],
      answer: '≈ 19,9°; toplam 1,00 g, okuma güvenilir',
      verify: [[deg(Math.asin(0.34 / Math.hypot(0.34, 0.94))), 19.9, 0.05], [Math.hypot(0.34, 0.94), 1, 0.005]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Açı **12,0°**, jiroskop **+30 °/s**, ivmeölçer **15,0°**, α = **0,98**, dt = **0,01 s**. Bir tur sonraki açı kaç? Bu artışın ne kadarı jiroskoptan gelir?',
      solution: ['Tahmin: 12,0 + 30 · 0,01 = 12,30°.', 'Yeni açı: 0,98 · 12,30 + 0,02 · 15,0 = 12,054 + 0,300 = 12,354°.', 'Artış 0,354°: 0,294° jiroskoptan (0,98 · 0,30), 0,060° ivmeölçerden (0,02 · 3).'],
      answer: '12,354°; artışın 0,294°’si jiroskoptan',
      verify: [[FU.yurut(1, { alfa: 0.98, dt: 0.01, hiz: () => 30, ivme: () => 15, a0: 12 }), 12.354, 1e-6]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Uçuş kartının döngüsü **2 ms**. τ = **0,8 s** için α kaç olmalı? Sapma **0,3 °/s** ise kalıcı hata ne kadar olur?',
      solution: ['α = 0,8 / 0,802 = 0,9975.', 'Kalıcı hata = 0,3 · 0,8 = 0,24°.'],
      answer: 'α = 0,9975; 0,24°',
      verify: [[FU.yurut(10000, { alfa: 0.8 / 0.802, dt: 0.002, hiz: () => 0.3 }), 0.24, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Kod `aci = 0` ile başlıyor, ama robot **30°** eğik duruyor. α = 0,98, dt = 0,01 s. Filtrenin hatası kaç saniye sonra **1°’nin** altına iner? Bu bekleme nasıl kaldırılır?',
      hint: 'Duran robotta hata her turda 0,98 ile çarpılır.',
      solution: ['n tur sonra hata = 30 · 0,98ⁿ.', '0,98ⁿ < 1/30 → n > ln 30 / −ln 0,98 = 3,401 / 0,0202 = 168,4 tur.', '169 tur ≈ 1,7 s.', '`setup()` içinde ivmeölçeri bir kez oku ve `aci` değişkenini o açıyla başlat.'],
      answer: '≈ 1,7 s; aci’yi ilk ivme açısıyla başlat',
      verify: [[30 - FU.yurut(168, { alfa: 0.98, dt: 0.01, ivme: () => 30 }) > 1 ? 1 : 0, 1, 1e-9], [30 - FU.yurut(169, { alfa: 0.98, dt: 0.01, ivme: () => 30 }) < 1 ? 1 : 0, 1, 1e-9]],
    },
    {
      kind: 'hesap', diff: 3,
      q: 'Kodda `dt = 0.01` sabit yazılmış, ama döngü gerçekte **12 ms** sürüyor. Robot **30 °/s** ile dönmeye devam ediyor, α = 0,98. Filtre açıyı ne kadar geriden izler?',
      hint: 'Her turda robot 0,36° döner, kod 0,30° toplar.',
      solution: ['Bir turda eksik kalan: 30 · (0,012 − 0,010) = 0,06°.', 'Hata sabitlenince e = α · (e + 0,06) → e = 0,98 · 0,06 / 0,02 = 2,94°.', 'Yanlış dt, jiroskoba sahte bir sapma eklenmesi gibidir; dönüş hızlandıkça hata da büyür.'],
      answer: '≈ 2,9° geriden',
      verify: [[0.36 * 3000 - FU.yurut(3000, { alfa: 0.98, dt: 0.01, hiz: () => 30, ivme: (t) => t * 36 }), 2.94, 0.01]],
    },
    {
      kind: 'hesap', diff: 3,
      q: 'Bir gimbal **±15°** ve **0,5 Hz** ile sallanıyor. Jiroskop kullanmadan, zaman sabiti **0,3 s** olan bir ortalama ile açı bulunuyor. Gecikmeden doğan hatanın genliği kaç derece?',
      given: ['hata genliği = A · ωτ / √(1 + (ωτ)²)'],
      solution: ['ω = 2π · 0,5 = 3,142 rad/s; ωτ = 0,942.', '0,942 / √(1 + 0,888) = 0,686.', '15 · 0,686 = 10,3°.', 'Gövde 15° sallanırken hata 10°: bu açıyla denge kurulamaz.'],
      answer: '≈ 10,3°',
      verify: [[FU.gecik(15, 0.5, 0.3), 10.29, 0.06]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Sapma **b**, titreşimin RMS’i **σ**, döngü süresi **dt**. α’nın 1’e yakın olduğunu kabul edip toplam hatayı en küçük yapan α’yı türet. Dersteki değerlerle (b = 1,5 °/s, σ = 3,46°, dt = 0,01 s) sayıyı bul ve ölçümle karşılaştır.',
      hint: 'x = 1 − α yaz. Kayma ≈ b·dt/x, titreşimin karesi ≈ σ²·x/2.',
      solution: ['x = 1 − α küçükse: kayma e ≈ b·dt / x, titreşim n² ≈ σ² · x / 2.', 'Toplam hatanın karesi: H = (b·dt)² / x² + σ²·x / 2.', 'Türevi sıfır: −2(b·dt)² / x³ + σ² / 2 = 0 → x³ = 4·(b·dt)² / σ².', 'x³ = 4 · 0,000225 / 11,97 = 0,0000752 → x = 0,0422 → α ≈ 0,958.', `Simülasyonda denenen değerler içinde en küçük hata α = 0,96’da çıktı: ${fmt(FU.o.alfa[0.96])}°.`],
      answer: '1 − α = ∛(4·(b·dt)²/σ²); burada α ≈ 0,958',
      verify: [[FU.enIyi(1.5, 3.46, 0.01), 0.958, 0.002]],
    },
    {
      kind: 'kavram', diff: 1,
      q: 'Bir arkadaşın “ivmeölçer kaymıyor, jiroskoba ne gerek var?” diyor. Uçan bir drone’u örnek vererek iki neden söyle.',
      solution: ['Motor ve pervaneler titreşir; ivmeölçerin açısı her okumada sıçrar. Bu açıyla sürülen motorlar da titrer ve ısınır.', 'Drone hızlanırken ve dönerken ivmeölçer yerçekimine ek ivme de ölçer; gösterdiği yön aşağı değildir.', 'Ortalamak titreşimi siler ama açıyı geciktirir. Jiroskop dönüşü o anda bildirir.'],
      answer: 'Titreşim ve hızlanma ivmeölçeri yanıltır; ortalama ise geç kalır.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Tümler filtre yatış ve yunuslamayı düzeltir, sapmayı (yaw) düzeltemez. Neden? Drone yönünü nasıl bilir?',
      solution: ['İvmeölçer yalnız “aşağı”nın yönünü bilir. Drone düz dururken kendi çevresinde dönerse aşağının yönü sensöre göre değişmez.', 'Bu yüzden yaw için ivmeölçerden gelen bir düzeltme açısı yoktur; jiroskop tek başına kalır ve kayar.', 'Pusula (manyetometre) kuzeyi bilir ve aynı filtrede ivmeölçerin yerini alır. Hareket hâlinde GPS hızının yönü de kullanılabilir.'],
      answer: 'Yerçekimi dönüşte değişmez; yaw’ı pusula ya da GPS düzeltir.',
    },
    {
      kind: 'yorum', diff: 2,
      q: `Aynı deneyde ölçülen RMS hatalar: α = 0,90 → ${fmt(FU.o.alfa[0.9])}°; 0,96 → ${fmt(FU.o.alfa[0.96])}°; 0,98 → ${fmt(FU.o.alfa[0.98])}°; 0,995 → ${fmt(FU.o.alfa[0.995])}°. Eğri neden önce iniyor, sonra çıkıyor? Titreşimi yarıya indirsen en iyi α hangi yöne kayar?`,
      solution: ['Küçük α’da hatanın çoğu titreşimdir; α büyüdükçe azalır.', 'Büyük α’da hatanın çoğu jiroskop kaymasıdır; sapma · τ ile hızla büyür.', 'Titreşim azalırsa filtrelemeye daha az ihtiyaç kalır: ivmeölçere daha çok güvenilir, en iyi α **küçülür**. Formülde x³, 1/σ² ile orantılıdır; σ yarıya inince x 1,59 katına, α yaklaşık 0,933’e gelir.'],
      answer: 'Titreşim ile kayma ters yönde değişir; titreşim azalınca en iyi α küçülür (≈ 0,93).',
      verify: [[FU.enIyi(1.5, 1.73, 0.01), 0.933, 0.005]],
    },
    {
      kind: 'kod', diff: 3,
      q: 'Araç sert fren yapınca ivmeölçer yanlış açı veriyor. Filtreyi, toplam ivme **0,85 g ile 1,15 g** dışına çıktığında yalnız jiroskopla ilerleyecek biçimde yaz. Bu çözümün zayıf yanı nedir?',
      hint: 'Toplam ivme: `sqrt(ax*ax + ay*ay + az*az)`. O turda ALFA yerine 1 kullan.',
      solution: ['`float g = sqrt(sq(mpu.getAccX()) + sq(mpu.getAccY()) + sq(mpu.getAccZ()));`', '`float a = (g > 0.85 && g < 1.15) ? ALFA : 1.0;`', '`aci = a * (aci + jiroHiz * dt) + (1 - a) * ivmeAci;`', 'Zayıf yanı: 0,5 g’lik yatay fren toplamı √(1 + 0,25) = 1,12 g yapar ve sınırdan geçer; oysa açı hatası 27°’dir. Sınır daraltılırsa titreşim yüzünden düzeltme hiç yapılmayabilir.', 'Uzun süren ivmede filtre yalnız jiroskopla kalır ve kayar.'],
      answer: 'Toplam ivme 1 g’den uzaksa a = 1. Yatay ivmeyi her zaman yakalayamaz.',
      verify: [[Math.hypot(1, 0.5), 1.118, 0.001], [deg(Math.atan(0.5)), 26.6, 0.1]],
    },
    {
      kind: 'tasarim', diff: 3,
      q: 'İki ürün için filtre seçeceksin: (a) iki tekerlekli denge robotu, döngü 5 ms, motor titreşimi yüksek; (b) güneş panelinin eğimini ölçen, saatlerce duran bir kutu. Her biri için hangi sensörleri, τ’yu ve α’yı seçersin? Nasıl sınarsın?',
      solution: ['(a) İki sensör de gerekir. Titreşim yüksek ve hareket hızlı: τ ≈ 0,5–1 s. α = 0,5 / 0,505 = 0,990. Açılışta robot dik ve hareketsiz tutulup jiroskop sapması ölçülür; ısınınca kaymaması için integral terimi eklenir.', '(a) sınama: robotu 30°’lik gönyeye daya, motorlar çalışırken açıyı oku; sonra elinle hızlıca eğip gecikmeyi seri çizicide izle.', '(b) Panel çok yavaş hareket eder; jiroskop gereksizdir ve yalnız kayma getirir. İvmeölçer tek başına, uzun ortalamayla (τ ≈ 5–10 s) yeter. Bu, α’lı ortalamanın jiroskopsuz hâlidir.', '(b) sınama: su terazisiyle 0°’yi, gönyeyle 30°’yi denetle; rüzgârlı günde değerin ne kadar oynadığını kaydet.'],
      answer: '(a) iki sensör, τ ≈ 0,5 s, α ≈ 0,99 + sapma kestirimi; (b) yalnız ivmeölçer, uzun ortalama.',
    },
  ],
};

export default {
  level: 21,
  lessons: [L_ITKI, L_KV, L_TASARIM, L_PID, L_MOD, L_GOREV, L_ENGEL, L_PLATFORM, L_ASKI, L_YASAK, L_HAT, L_KULE, L_CATI, L_IKMAL, L_MIKSER, L_FUZYON, L_HARITA, L_ENKISA, L_EGRI, L_GPSSIZ, L_KURAL],
};
