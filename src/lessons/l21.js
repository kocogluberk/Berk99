// Seviye 21 — Drone
// İtki ve pervane, motor KV ve pil, tasarım hesabı, PID ayarı, uçuş modları, otonom görev kodu, engel algılama ve keşif.
// Devre dersleri itki standıyla; tasarım/uçuş dersleri Drone atölyesinde (Araçlar → 🛩 Drone atölyesi) yapılır.
import { DRONE_PROJECTS } from '../presets-drone.js';
import { PROJECTS as DRONE2_PROJECTS, CF_CODE, MX as MXP, MX_CODE } from '../presets-drone2.js';
import { MOTORS, PROPS, BATTERIES, PRESETS as DESIGNS } from '../drone/catalog.js';
import { motorPoint, propCoeffs, cellOCV, analyze } from '../drone/design.js';
import { yuzde, yuzdede } from '../drone/ek.js';
import { byLabel, serialHas, lastNum, stateOf, sketch, sym, ARROW_DEF, plot } from './kit.js';

/** Drone atölyesi açıldıysa son durum (ders adımları okur). */
const drone = () => globalThis.__droneShop?.lessonStats?.() || null;
const project = (name) => DRONE_PROJECTS.find((p) => p.name.startsWith(name)).build();
const bldc = (x) => stateOf(x, 'bldc');
const escSt = (x) => stateOf(x, 'esc');

// ------------------------------------------------------------------ 21.15–21.21: ortak yardımcılar
/** Son biten görev bu görevse sonucu, değilse null */
const gorev = (id) => {
  const m = drone()?.mission;
  return m?.id === id ? m : null;
};
/** Görev sekmesinde kayıtlı kod ve içindeki bir sabitin değeri (“… = 0.55” → 0,55) */
const misKod = (id) => globalThis.__droneShop?.challengeState?.().codes?.[id] ?? '';
const kodSayi = (id, ad) => Number(misKod(id).match(new RegExp(`\\b${ad}\\s*=\\s*([\\d.]+)`))?.[1]);
const virg = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−'); // Türkçe ondalık virgül

/**
 * Simülasyonda ölçülmüş değerler (5" Freestyle, görevin kendi rüzgârı ve ölçüm hatası). Anlatım, sorular ve föyler
 * buradan okur; tests/lessons-l21b.test.js hepsini yeniden ölçer.
 */
export const OLC21 = {
  // n: sayılan kare, c3: en az üç karede görülen alan (%), t: süre (s), serit: şerit sayısı
  harita: {
    onde: { '0.0': { n: 16, c3: 23.4 }, 0.15: { n: 20, c3: 40.5 }, '0.30': { n: 24, c3: 58.4 }, 0.45: { n: 28, c3: 89.5 }, '0.60': { n: 36, c3: 93.2 }, '0.70': { n: 48, c3: 98.6 }, '0.80': { n: 72, c3: 99.8 } },
    yanda: { '0.10': { serit: 2, n: 24, c3: 87.3, t: 51.2 }, '0.30': { serit: 3, n: 36, c3: 93.4, t: 69.9 }, 0.55: { serit: 4, n: 48, c3: 98.6, t: 83.2 }, '0.70': { serit: 6, n: 72, c3: 100, t: 106.1 } },
    coz: { n: 36, c3: 97.3, t: 67.9 }, // H 10,5 · YANDA 0,45 · 5 m/s
    tavan: { cek: 33, n: 17, c3: 40.4 }, // aynısı H = 11 ile: karelerin yarısı 11 m sınırının üstünde
    ort: 6.44, // örnek kod: bir noktanın görüldüğü kare sayısının alan ortalaması
  },
  // yol: uçulan yol (m), mah: harcanan pil; t: süre (s)
  dagitim: {
    ornek: { t: 119, yol: 126, mah: 209, puan: 94 },
    liste: { t: 136.3, yol: 215, mah: 239, puan: 62 }, // listedeki sırayla
    coz: { t: 105.6, yol: 122, mah: 185 }, // 6,2 m’de uç, 3,2 m’de bırak
    // rastgele 1000 durak kümesi (7 durak, 40 × 40 m): turun en kısasına oranı ve en kısayı bulma payı
    rast: { liste: 1.539, nn: 1.07, nnTam: 0.183, opt: 1.005, optTam: 0.805 },
  },
  // isik: LED’in yandığı süre (s), sapma: ışığın eğriden ortalama uzaklığı (m), cizilen: kalbin görünen payı (%)
  gosteri: {
    ornek: { t: 62.6, isik: 29.9, sapma: 0.15, cizilen: 93 },
    sabitDu: { t: 48.8, isik: 15.8, sapma: 0.52, cizilen: 62 }, // u her turda 0,02 artar
    hizli: { t: 52.4, isik: 19.4, sapma: 0.256, cizilen: 85 }, // HIZ 1,7: düşey hız sınırı aşılır
    coz: { t: 53.5, isik: 20.8, sapma: 0.146, cizilen: 93 }, // yatayda 2, düşeyde 1,2 m/s
    yavasDu: { isik: 31.5, puan: 99 }, // u her turda 0,01 artar
    hiz: { 0.8: 0.129, 1.1: 0.15, 1.4: 0.155, 1.5: 0.183, 1.7: 0.256, '2.0': 0.373 }, // sabit HIZ → sapma (m)
  },
  // yakin: duvara en yakın uzaklık (m), kayma: hizVer(0,0,0,0) iken yana sürüklenme (m/s), artik: K_YAN → ortadan kalan uzaklık (m)
  // fren: hız (m/s) → sıfır hız komutundan duruşa kadar alınan yol (m)
  kanyon: {
    ornek: { t: 48.6, yakin: 1.59, puan: 98 },
    donmez: { t: 19.0 }, // K_DON = 0: ilk virajda çarpar
    hizli: { 2.2: { t: 39.3, yakin: 1.28, puan: 95 }, 3: { t: 33.0, yakin: 0.95, puan: 87 } },
    carpan: { v: 4, t: 11.8 },
    coz: { t: 37.6, yakin: 1.39, puan: 97 },
    kayma: 0.13,
    artik: { 0.3: 0.34, 0.6: 0.14, 1.2: 0.06 },
    fren: { 1.6: 1.26, 2: 1.74, 3: 3.24, 4: 5.16 },
  },
  // pay: PAY (m) → uçulan yol (m), bölgelere en yakın uzaklık (m); dusus: yükseklik (m) → motorlar kapatılınca çarpma hızı (m/s)
  yasak: {
    pay: { '0.0': { ihlal: 0.1 }, 1.5: { yol: 57.5, yakin: 1.37, puan: 100 }, '3.0': { yol: 57.6, yakin: 2.91, puan: 100 }, '4.0': { yol: 97.1, yakin: 3.92, puan: 41 } },
    dusus: { fs5: { 5: 9.0, 10: 11.8, 20: 14.5, 30: 15.7 }, f450: { 10: 10.5, 20: 11.9, 30: 12.3 }, hex: { 10: 11.8, 20: 14.6, 30: 15.8 } },
  },
  // airmode: simülatörün uçuş kartında akro modda tam yatış isteği, gaz (0–1) → 90° dönene kadar geçen süre (s)
  mikser: { airmode: { 0: { acik: 0.146, kapali: 0.268 }, 0.5: { acik: 0.166, kapali: 0.166 }, 1: { acik: 0.166, kapali: 0.176 } } },
  // tümler filtre projesi, 25–30 s penceresinin RMS hataları (°): α → hata; ort: jiroskopsuz ortalama; kest: sapma kestirimli (KI = 0,5)
  fuzyon: { ivme: 3.62, jiro: 41.19, alfa: { 0.9: 0.84, 0.95: 0.6, 0.96: 0.57, 0.98: 0.79, 0.99: 1.51, 0.995: 3.01 }, ort: 7.42, kest: 0.28, sapma: -1.62 },
};
/** Kod görevlerinin çözümü: [örnek koddaki parça, yenisi]. Testler bunları örnek koda uygular. */
export const COZ21 = {
  harita: [['H = 10;', 'H = 10.5;'], ['YANDA = 0.55;', 'YANDA = 0.45;'], ['hizAyarla(4);', 'hizAyarla(5);']],
  dagitim: [
    ['kalkis(7);', 'kalkis(6.2);'],
    ['git(x[d], y[d], 7);\n    git(x[d], y[d], 3);\n    teslimEt();\n    git(x[d], y[d], 7);', 'git(x[d], y[d], 6.2);\n    git(x[d], y[d], 3.2);\n    teslimEt();\n    git(x[d], y[d], 6.2);'],
    ['git(0, 0, 7);', 'git(0, 0, 6.2);'],
  ],
  gosteri: [['    u += HIZ * 0.05 / max(ds, 0.6);', '    float dikey = abs(dh) / 0.01 / ds;\n    float v = min(2.0, 1.2 / max(dikey, 0.01));\n    u += v * 0.05 / max(ds, 0.6);']],
  kanyon: [['    float v = on < 3 ? ILERI * 0.5 : ILERI;', '    float v = constrain(sqrt(2 * 1.5 * max(on - 2.0, 0.0)), 0.8, 2.6);']],
  yasak: [['void setup() {', `const int EN_AZ_PIL = 60;          // %
const float EN_COK_RUZGAR = 8;     // m/s

bool ucusaHazir() {
  float rx = ruzgarX(), ry = ruzgarY();
  if (pil() < EN_AZ_PIL) return false;
  if (sqrt(rx * rx + ry * ry) > EN_COK_RUZGAR) return false;
  return true;
}

void setup() {`], ['  hizAyarla(4);', '  if (!ucusaHazir()) { Serial.println("KALKMA"); return; }\n  Serial.println("HAZIR");\n  hizAyarla(4);']],
};

// --- 21.17: görevin kamerası (drone/missions2.js FOOT) ve ona uyan 1 inçlik algılayıcı
export const D21H = { kg: 0.8, ky: 1.2, sw: 13.2, sh: 8.8, f: 11, px: 5472, py: 3648, W: 28, D: 20, tavan: 11 };
/** Bir pikselin yerdeki boyu (mm), h metre yükseklikten */
export const gsd21 = (h) => (D21H.sw / D21H.px / D21H.f) * h * 1000;
/** Art arda iki kare arasındaki yol ve komşu iki şerit arasındaki uzaklık (m) */
export const adim21 = (h, p) => D21H.kg * h * (1 - p);
export const aralik21 = (h, p) => D21H.ky * h * (1 - p);

// --- 21.18: tur hesabı (görevin C++ kodunun aynısı). P[0] evdir, t: ziyaret sırası.
const uz21 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const turBoyu21 = (P, t) => t.reduce((s, i, k) => s + uz21(P[i], P[t[(k + 1) % t.length]]), 0);
export function enYakin21(P) {
  const t = [0];
  while (t.length < P.length) {
    let b = -1;
    for (let j = 1; j < P.length; j++) if (!t.includes(j) && (b < 0 || uz21(P[t.at(-1)], P[j]) < uz21(P[t.at(-1)], P[b]))) b = j;
    t.push(b);
  }
  return t;
}
/** 2-opt; ara: her iyileştirmeden sonraki turlar */
export function ikiOpt21(P, t0) {
  let t = [...t0];
  const ara = [];
  for (let degisti = true; degisti; ) {
    degisti = false;
    for (let i = 1; i < t.length - 1; i++)
      for (let j = i + 1; j < t.length; j++) {
        const u = [...t.slice(0, i), ...t.slice(i, j + 1).reverse(), ...t.slice(j + 1)];
        if (turBoyu21(P, u) >= turBoyu21(P, t) - 0.01) continue;
        t = u;
        ara.push(u);
        degisti = true;
      }
  }
  return { t, ara };
}
/** Derste karşılaştırma için kullanılan altı duraklı küme */
export const DURAK21 = [[0, 0], [1, 10], [24, 10], [13, 11], [10, 0], [5, 18], [22, 5]];
const misSeri = (id) => {
  const r = globalThis.__droneShop?.misRun;
  return r?.id === id ? r.serial.map((q) => q.text).join('\n') : '';
};

/** Duruş yolu (m): tepki gecikmesi boyunca sabit hız + a ivmesiyle fren. Simülatörden: 0,45 s ve 2,4 m/s². */
export const DUR21 = { gec: 0.45, a: 2.4 };
export const durus21 = (v) => v * DUR21.gec + (v * v) / (2 * DUR21.a);

/** Düşen drone: kütle (kg) ve sürükleme alanı C_d·A (m²), simülatörün gövde modelinden (yasak görevi, sensörler takılı) */
export const DUS21 = { fs5: { m: 0.56, cda: 0.032 }, f450: { m: 0.87, cda: 0.09 }, hex: { m: 2.341, cda: 0.13 } };
/** Son hız (m/s) ve h metre düşüşten sonraki hız (m/s); hava yoğunluğu 1,225 kg/m³ */
export const vSon21 = ({ m, cda }) => Math.sqrt((2 * m * 9.81) / (1.225 * cda));
export const vDus21 = (d, h) => vSon21(d) * Math.sqrt(1 - Math.exp((-2 * 9.81 * h) / vSon21(d) ** 2));
const denetimVar = () => { const k = misKod('yasak'); return /pil\s*\(\s*\)/.test(k) && /ruzgar[XY]\s*\(\s*\)/.test(k); };

/** Hazır masa projesi (presets-drone2.js) ve onun, kodu değiştirilmiş hâli */
const masa = (name) => DRONE2_PROJECTS.find((p) => p.name.startsWith(name)).build();
const masaKod = (name, code) => {
  const c = masa(name);
  c.components.find((k) => k.type === 'uno').props.code = code;
  return c;
};
const degis21 = (s, pairs) => pairs.reduce((t, [a, b]) => {
  if (!t.includes(a)) throw new Error(`kodda yok: ${a}`);
  return t.replace(a, () => b);
}, s);

// 21.15 motor mikseri: proje kodundan karıştırma tablosu ve doyma bölümü çıkarılır
const MIKS_SATIR = MX_CODE.match(/const int MIKS\[4\]\[3\] = .*\n/)[0];
const DOYMA = MX_CODE.slice(MX_CODE.indexOf('  // Doyma:'), MX_CODE.indexOf('  int m[4];'));
/** Tablosu dolu, sınıra dayanan motoru tek tek kırpan kod (ilk kod görevinin çözümü) */
export const MIKS_KIRP = degis21(MX_CODE, [
  [DOYMA, '  // TODO 2: motoru tek tek kırpma. Farkı koru, toplu gazı (taban) kaydır.\n  float taban = gaz;\n\n'],
  ['round(taban + fark[i] * olcek);              // gaz kapalıyken motorlar durur', 'constrain(round(taban + fark[i]), BOSTA, TAM);'],
  ['digitalWrite(DOYMA_LED, doydu && gaz >= 5);', 'digitalWrite(DOYMA_LED, abs(taban - gaz) > 0.5 && gaz >= 5);'],
]);
const MIKS_STUB = degis21(MIKS_KIRP, [[MIKS_SATIR, '// TODO 1: her satırda motorun yatış, yunuslama ve sapma işaretini (+1 ya da -1) yaz\nconst int MIKS[4][3] = { {0, 0, 0}, {0, 0, 0}, {0, 0, 0}, {0, 0, 0} };\n']]);
/** Potlar ve seri ekrandaki son motor değerleri */
const pot21 = (x, ad) => byLabel(x, ad)?.props.position ?? 50;
const motor21 = (x) => [1, 2, 3, 4].map((i) => lastNum(x, new RegExp(`M${i}:(\\d+)`)));
const potlar21 = (x) => ({ gaz: pot21(x, 'Gaz'), yatis: pot21(x, 'Yatış'), yunus: pot21(x, 'Yunuslama'), sapma: pot21(x, 'Sapma') });
const fark21 = (x) => { const m = motor21(x); return m[3] == null ? 0 : m[3] - m[0]; };

// 21.16 sensör füzyonu: filtre satırı çıkarılmış kod ve jiroskop sapmasını da kestiren kod
const FUZ_SATIR = CF_CODE.match(/^ {2}aci = ALFA \* .*\n/m)[0];
const FUZ_STUB = degis21(CF_CODE, [[FUZ_SATIR, '  // TODO: aci yalnız jiroskobu topluyor. İvmeölçerin açısına doğru yavaşça düzelt.\n  aci = aci + jiroHiz * dt;\n']]);
export const FUZ_KEST = degis21(CF_CODE, [
  ['float jiroAci = 0, aci = 0;', 'const float KI = 0.5;                       // sapmayı öğrenme hızı\nfloat sapma = 0;                            // jiroskop düzeltmesi (derece/s)\nfloat jiroAci = 0, aci = 0;'],
  [FUZ_SATIR, '  sapma += KI * (ivmeAci - aci) * dt;                              // hata hep aynı yöndeyse düzeltme büyür\n  aci = ALFA * (aci + (jiroHiz + sapma) * dt) + (1 - ALFA) * ivmeAci;\n'],
]);
const kod21 = (x) => x.circuit.components.find((k) => k.type === 'uno')?.props.code ?? '';
/** Hata özetindeki son değer: 'ivme' | 'jiro' | 'tumler' */
const rms21 = (x, ad) => lastNum(x, new RegExp(`${ad}=([\\d.]+)`));
/** Deney koşulları değişmemiş: sapma, titreşim ve sallanma projedeki gibi */
const kosul21 = (x) => [/SAPMA = 1\.5;/, /TITRESIM = 6\.0;/, /GENLIK = 20\.0/, /SANAL = true/].every((r) => r.test(kod21(x)));

export const L21 = [
  // ------------------------------------------------------------------ 21.1 itki
  {
    id: 'l21-itki',
    level: 21,
    title: '21.1 İtki ve pervane',
    tagline: 'Pervane havayı aşağı iter, hava drone’u yukarı',
    duration: '35 dk',
    parts: ['Arduino Uno', '4S LiPo', '30 A ESC', '2207 2450KV fırçasız motor + 5" pervane', 'HX711 + yük hücresi', 'Potansiyometre'],
    goals: ['Statik itkinin devrin karesiyle arttığını ölçmek', 'Pervane çapı ve adımının etkisini bilmek', 'İtki standında gaz–itki eğrisi çıkarmak'],
    setup: () => project('Drone motoru itki'),
    setupText: 'İtki standı hazır: pot **A0** → gaz (1000–2000 µs) → ESC (pin 9) → 2207 motor + 5" pervane; HX711 DT 3, SCK 2. Pot başta en düşükte: ESC silahlanır.',
    steps: [
      { text: 'Simülasyonu başlat, ESC silahlansın; sonra **Gaz** potunu yaklaşık **%40**’a çevir. Motor en az **10 000 dev/dk** dönsün.', check: (x) => escSt(x)?.phase === 'armed' && (bldc(x)?.rpm ?? 0) > 10000, why: 'ESC açılışta gazı en düşük görünce silahlanır; pot darbe genişliğini artırınca motor hızlanır.' },
      { kind: 'measure', text: 'Bu gazda itki kaç gram? (Seri çizicideki **itki_g** ya da motor kartındaki itki)', unit: 'g', answer: (x) => bldc(x)?.thrustG ?? 0, tol: 0.1, abs: 15, why: 'Yük hücresi motorun itkisini doğrudan ölçer; değer birkaç gram titrer (4 örnek ortalaması).' },
      { kind: 'calc', text: '10 000 dev/dk’da itki **400 g**. Aynı pervanede **20 000 dev/dk**’da yaklaşık kaç g?', unit: 'g', answer: 1600, tol: 0.03, why: 'T ∝ n²: devir 2 katı → itki 4 katı = 1600 g.' },
      { kind: 'predict', text: 'Aynı devirde 5" yerine **6"** pervane takarsan itki yaklaşık ne olur?', options: ['%20 artar', '~2 katına çıkar', 'Değişmez', 'Azalır'], answer: 1, why: 'T ∝ D⁴: (6/5)⁴ ≈ 2,07. Ama motor aynı devri bu yükte veremez: akım çok artar.' },
      { kind: 'calc', text: 'Ct = **0,1**, ρ = 1,225 kg/m³, n = **400 dev/s**, D = **0,127 m**. Statik itki kaç N?', unit: 'N', answer: 5.1, tol: 0.03, why: 'T = 0,1 · 1,225 · 400² · 0,127⁴ ≈ 5,1 N ≈ 520 g.' },
      { text: 'Gazı **tam**a aç: itki **1200 g**’ın üzerine çıksın. Seri porttaki `itki_g` değerini izle.', check: (x) => (bldc(x)?.thrustG ?? 0) > 1200 && (lastNum(x, /itki_g:(-?\d+)/) ?? 0) > 1000, why: '2207 2450KV + 5" pervane 4S’de standda ~1,6 kg itki verir; pil sarkması bunu biraz düşürür.' },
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
    parts: ['Arduino Uno', '4S 1300 mAh LiPo', '30 A ESC', '2207 2450KV motor', 'Buton'],
    goals: ['KV değerinden boşta devri hesaplamak', 'LiPo C değeri ve hücre sayısını okumak', 'ESC kalibrasyonunu ve silahlanmayı anlamak'],
    setup: () => project('ESC kalibrasyonu'),
    setupText: 'ESC kalibrasyon devresi: kod açılışta 2000 µs, sonra 1000 µs gönderir; butona (pin 4) her basışta gaz %10 artar.',
    steps: [
      { text: 'Simülasyonu başlat. ESC kalibrasyonu bitsin ve silahlansın (seri port: **“Hazir”**).', check: (x) => serialHas(x, 'Hazir') && escSt(x)?.phase === 'armed', why: 'Açılışta 2000 µs → kalibrasyon kipi; ardından 1000 µs en düşük olarak kaydedilir ve ESC silahlanır.' },
      { kind: 'calc', text: '**1750KV** motor dolu 4S pille (**16,8 V**) yüksüz kaç dev/dk döner?', unit: 'dev/dk', answer: 29400, tol: 0.02, why: '1750 × 16,8 = 29 400 dev/dk. Pervaneyle yük altında ~%70’i kadar.' },
      { text: 'Butona basarak gazı **%30**’a çıkar; motor dönsün.', check: (x) => (lastNum(x, /Gaz: %(\d+)/) ?? 0) >= 30 && (bldc(x)?.rpm ?? 0) > 5000, why: 'writeMicroseconds(1000 + gaz·10): %30 → 1300 µs. ESC’nin 20 µs’lik ölü bölgesi düşülünce motorun gördüğü gaz ≈ (1300 − 1020) / 980 ≈ %29 olur.' },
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
    world: { drone: { tab: 'mission', mission: 'orman' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi. Orman görevi tasarıma ön engel sensörünü (ToF) kendisi ekler.',
    steps: [
      { text: '**Görev** sekmesinde **Orman geçidi**ni seç ve örnek kodu çalıştır: drone taçların altında kalarak açıklığa insin.', check: () => { const m = drone()?.mission; return m?.id === 'orman' && m.ok; }, why: 'Her sıranın önünde onMesafe() < 3 olunca drone yana kayar; geçidi bulunca ileri devam eder.' },
      { kind: 'calc', text: 'Drone **2 m/s** ile uçuyor, tepki süresi **0,2 s**, fren yavaşlaması **4 m/s²**. Engeli gördükten sonra kaç metrede durur?', unit: 'm', answer: 0.9, tol: 0.05, why: 'd = v·t_r + v²/(2a) = 2·0,2 + 4/8 = 0,4 + 0,5 = 0,9 m. Sensör eşiği (3 m) bunun epey üstünde: güvenli.' },
      { kind: 'predict', text: 'Aynı kodda `hizAyarla(1.5)` yerine `hizAyarla(6)` yazarsan en olası sonuç?', options: ['Daha hızlı ve aynı güvenlikte biter', 'Fren mesafesi ~16 kat artar; drone ağaca çarpabilir', 'Sensör daha uzağı görür', 'Drone yükselir'], answer: 1, why: 'v²/(2a): hız 4 kat → fren mesafesi 16 kat. Üstelik adımlar uzayınca sensör seyrek okunur.' },
      { text: '**Keşif görevi:** **Fotoğraf keşfi** görevini bitir: dört hedefin fotoğrafını çek ve eve in (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'kesif' && m.ok && m.stars >= 2; }, why: 'Dizi + for döngüsü: aynı git → bekle → fotoğraf sırası her hedefe uygulanır; sabit noktalar yerine liste kullanmak rotayı değiştirmeyi kolaylaştırır.' },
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
  {
    id: 'l21-aski',
    level: 21,
    title: '21.9 Askılı yük: drone ve sarkaç',
    tagline: 'İpteki yük bir sarkaçtır: yavaş hızlan, salınımı bekle, yere koy',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', '3 m ip + paket'],
    goals: ['Askılı yükün sarkaç gibi davrandığını ve periyodunu hesaplamak', 'İvmenin yükü ne kadar açılandırdığını bulmak', 'Yükü havadan bırakmanın çarpma hızını hesaplamak', 'Sensörle (salınım, yukYerde) karar veren bir teslimat yazmak'],
    world: { drone: { tab: 'mission', mission: 'aski' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Askılı yük**.',
    steps: [
      { text: '**Askılı yük** görevini örnek kodla çalıştır: paket alana yumuşakça konsun (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'aski' && m.ok && m.stars >= 2; }, why: 'Yavaş seyir, hedefte salınımı bekleme ve 0,25 m’lik alçalma adımları paketi ~0,5 m/s ile yere koyar.' },
      { kind: 'calc', text: '3 m ipteki paketin salınım periyodu kaç saniye? (g = 9,81 m/s²)', unit: 's', answer: 3.47, tol: 0.05, why: 'T = 2π·√(3/9,81) = 2π·0,553 ≈ 3,47 s.' },
      { kind: 'calc', text: 'Drone yatayda **2 m/s²** ile hızlanıyor. İp düşeyle kaç derece açı yapar?', unit: '°', answer: 11.5, tol: 0.3, why: 'tan θ = a/g = 2/9,81 = 0,204 → θ ≈ 11,5°.' },
      { kind: 'predict', text: 'Paketi yerden **1 m** yüksekte bırakırsan ne olur?', options: ['Yumuşakça konar', 'Yere ~4,4 m/s ile çarpar; üstelik salınıyorsa hedeften kayar', 'Havada kalır', 'Drone düşer'], answer: 1, why: 'v = √(2·9,81·1) ≈ 4,4 m/s: hassas yük için fazla. Örnek kod paket yere değdikten sonra ipi çözer.' },
    ],
    quiz: [
      { q: 'Askılı yükün salınım periyodu neye bağlıdır?', options: ['Yükün kütlesine', 'İpin boyuna (ve g’ye)', 'Drone’un hızına', 'Pil gerilimine'], answer: 1, explain: 'T = 2π√(L/g): kütle sadeleşir. Uzun ip daha yavaş salınır.' },
      { q: 'Salınımı azaltmanın en basit yolu nedir?', options: ['Daha hızlı uçmak', 'Yavaş ve yumuşak hızlanmak, hedefte beklemek', 'İpi kısaltıp hızlı dönmek', 'Motorları kapatmak'], answer: 1, explain: 'Denge açısı ivmeyle orantılı: küçük ivme küçük salınım demektir.' },
      { q: 'Paket yere değince ip neden gevşer?', options: ['Paket hafifler', 'Yer paketi taşır; ip artık çekmek zorunda değildir', 'İp kopar', 'Drone yükselir'], answer: 1, explain: 'İp yalnızca çeker; zemin tepkisi ağırlığı karşılayınca gerilme sıfıra iner, salinim() de 0 olur.' },
    ],
    summary: ['İpteki yük sarkaçtır: T = 2π√(L/g), kütleden bağımsız.', 'İvme a → denge açısı tan θ = a/g; yavaş uç.', 'Salınımı sensörle bekle, yere koy, sonra ipi çöz.'],
    further: 'hizAyarla(2) yerine 6 ile uç: en büyük salınım ve bekleme süresi nasıl değişti? Sonra hedefte `yonel(14 − k·salinimX(), …)` gibi küçük düzeltmelerle salınımı söndürmeyi dene; k’nin işareti önemli.',
  },
  {
    id: 'l21-yasak',
    level: 21,
    title: '21.10 Yol planlama: yasak bölgeler ve BFS',
    tagline: 'Haritayı ızgaraya böl, genişlik öncelikli ara, ara noktaları kısalt',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)'],
    goals: ['Haritayı hücrelere bölüp engelleri “kapalı hücre” olarak işaretlemek', 'Genişlik öncelikli aramanın (BFS) en kısa ızgara yolunu neden bulduğunu anlamak', 'onceki[] dizisiyle yolu hedeften geri izlemek', 'Görüş hattı kontrolüyle ızgara yolunu birkaç ara noktaya indirmek', 'GPS hatası için güvenlik payı bırakmak'],
    world: { drone: { tab: 'mission', mission: 'yasak' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Yasak bölgeler**.',
    steps: [
      { text: '**Yasak bölgeler** görevini örnek kodla çalıştır: drone bölgelere girmeden (26, 24) pistine insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'yasak' && m.ok && m.stars >= 3; }, why: 'BFS en kısa ızgara yolunu bulur, görüş hattı onu üç ara noktaya indirir; 1,5 m pay GPS hatasını karşılar.' },
      { kind: 'calc', text: 'Izgara X ve Y’de **−10 … 34 m** aralığını **2 m** adımla kaplıyor (iki uç dahil). Toplam kaç hücre var?', unit: 'hücre', answer: 529, tol: 0.5, why: 'Her eksende (34 − (−10)) / 2 + 1 = 23 hücre; 23 × 23 = 529. Bu yüzden diziler 529 elemanlı.' },
      { kind: 'calc', text: 'BFS yolu **26 hücre** (başlangıç ve hedef dahil), hücreler 2 m arayla. Drone bu basamaklı yolu aynen uçsa kaç metre yol alır?', unit: 'm', answer: 50, tol: 0.5, why: '26 hücre arasında 25 adım vardır: 25 × 2 = 50 m. Görüş hattıyla kısaltılmış yol ~44,5 m.' },
      { kind: 'predict', text: 'Hedefe hiç yol yoksa (tüm geçitler kapalı) BFS ne yapar?', options: ['Sonsuza dek döner', 'Kuyruk boşalır ve onceki[hedef] −1 kalır: “yol yok” denebilir', 'En yakın bölgeden geçen bir yol döndürür', 'Rastgele bir yol bulur'], answer: 1, why: 'Her hücre en çok bir kez kuyruğa girer; açık hücreler bitince arama durur. Örnek kod bu durumda “Yol bulunamadı!” yazar ve kalkmaz.' },
    ],
    quiz: [
      { q: 'BFS neden en kısa (en az adımlı) ızgara yolunu bulur?', options: ['Rastgele denediği için', 'Hücreleri başlangıca uzaklık sırasıyla ziyaret ettiği için: hedefe ilk varış en kısa yoldandır', 'Her yolu sonuna kadar denediği için', 'Hedefe doğru baktığı için'], answer: 1, explain: 'Kuyruk “önce yakınlar” sırasını korur; bu, kenar ağırlıkları eşit olan ızgaralarda en kısa yolu verir.' },
      { q: 'onceki[] dizisi ne işe yarar?', options: ['Ziyaret sayısını tutar', 'Her hücreye hangi hücreden gelindiğini saklar; yol hedeften geri izlenir', 'Yasak hücreleri işaretler', 'Hızı saklar'], answer: 1, explain: '−1 = henüz ziyaret edilmedi; aynı dizi hem “görüldü mü” hem “nereden” bilgisini taşır.' },
      { q: 'Güvenlik payı neden gerekir?', options: ['Pil tasarrufu için', 'GPS hatası ve köşelerdeki taşma drone’u planlanan çizgiden saptırır', 'Yasak bölgeler hareket ettiği için', 'BFS daha hızlı çalışsın diye'], answer: 1, explain: 'Plan bölgelerin pay kadar dışından geçer; gerçek uçuştaki sapma bu payın içinde kalır.' },
    ],
    summary: ['Engeller → kapalı hücreler; pay GPS hatasını karşılar.', 'BFS + onceki[] → en kısa ızgara yolu, hedeften geri izlenir.', 'Görüş hattıyla basamakları birkaç ara noktaya indir.'],
    further: 'PAY’ı 0,5 ve 3 yap: hangisinde yol bulunamıyor, hangisinde bölgeye giriliyor? Ardından 8 komşulu ızgara dene (çapraz adımlar √2·H): görüş hattı kısaltması olmadan yol ne kadar kısalır?',
  },
  {
    id: 'l21-hat',
    level: 21,
    title: '21.11 Hat izleme: P denetimi ve ileri bakış',
    tagline: 'Hatta olan sapmayı düzelt, hat boyunca ileriye bak, virajda yavaşla',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', 'Aşağı bakan kamera'],
    goals: ['Kameranın yerde gördüğü alanın yükseklikle büyüdüğünü hesaplamak', 'Hedef noktayı “yana düzeltme + ileri bakış” olarak kurmak', 'İleri bakış mesafesi ve hızın viraj kesmeye etkisini görmek', 'Sapmayı karesel ortalamayla ölçmek'],
    world: { drone: { tab: 'mission', mission: 'hat' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Boru hattı denetimi**.',
    steps: [
      { text: '**Boru hattı denetimi** görevini örnek kodla çalıştır: drone hattın %90’ından fazlasını izleyip eve insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'hat' && m.ok && m.stars >= 3; }, why: 'Yana düzeltme (KP = 1,5) drone’u hattın üstünde tutar, 3 m ileri bakış hat boyunca taşır; 2 m/s’de virajlarda açılmaz.' },
      { kind: 'calc', text: 'Kamera yerde **0,45·h** yarıçaplı daire görüyor. Drone **8 m**’deyse hattı görmek için en çok kaç metre yana sapabilir?', unit: 'm', answer: 3.6, tol: 0.05, why: '0,45 × 8 = 3,6 m. 4 m’de bu 1,8 m’ye iner: alçak uçuşta hat kolayca kaybolur.' },
      { kind: 'calc', text: 'Drone hattın **1 m** solunda; hat tam kuzeye gidiyor. KP = 1,5, ileri bakış 3 m. Hedef nokta drone’dan kaç metre uzakta? (doğu 1,5 m, kuzey 3 m)', unit: 'm', answer: 3.35, tol: 0.05, why: '√(1,5² + 3²) = √11,25 ≈ 3,35 m. Hedef hem hatta doğru hem ileride: drone çapraz yaklaşır.' },
      { kind: 'predict', text: 'Hızı 2 m/s’den **3 m/s**’ye çıkarırsan sapma ne olur?', options: ['Değişmez', 'Virajlarda drone dışa açılır, ortalama sapma büyür', 'Azalır, çünkü daha az zaman geçer', 'Drone hattı hiç göremez'], answer: 1, why: 'Hızlı giden drone’un yönünü değiştirmesi için daha büyük ivme gerekir; konum denetimi gecikir ve virajın dışına taşar (örnekte 0,6 m → ~1,1 m).' },
    ],
    quiz: [
      { q: 'İleri bakış (L) terimi olmadan ne olur?', options: ['Drone daha hızlı gider', 'Drone hattın üstüne gelir ve orada durur; hat boyunca ilerlemez', 'Hattı kaybeder', 'Hiçbir şey'], answer: 1, explain: 'Yalnız düzeltme terimi hatta en yakın noktayı hedefler: varınca hedef konumla aynı olur.' },
      { q: 'Kamera neden yükseklikle daha geniş alan görür?', options: ['Daha parlak olduğu için', 'Görüş açısı sabit: yarıçap ≈ h·tan(açı/2), yükseklikle orantılı', 'Pil daha çok harcandığı için', 'Görmez'], answer: 1, explain: 'Aynı açı daha uzaktaki yerde daha büyük daire kaplar.' },
      { q: 'Sapmayı RMS ile ölçmek neyi öne çıkarır?', options: ['Küçük sapmaları', 'Büyük sapmaları (kareleri alındığı için)', 'Süreyi', 'Pil tüketimini'], answer: 1, explain: 'Birkaç kötü viraj RMS’i belirgin artırır; puan buna göre düşer.' },
    ],
    summary: ['Kamera alanı yükseklikle büyür: 0,45·h.', 'Hedef = konum + KP·sapma + L·yön (saf takip).', 'Hız ve L virajda kesmeyi belirler; RMS ile ölç.'],
    further: 'ILERI’yi 1,5 / 3 / 5 m ve hızı 2 / 3 m/s yap; görev sonucu yazan sapmayı bir tabloya geçir. Hangi birleşim en kısa sürede en az sapmayı veriyor?',
  },
  {
    id: 'l21-kule',
    level: 21,
    title: '21.12 Kule denetimi: kutupsal koordinat ve yönelim',
    tagline: 'Bir yapının çevresinde eşit aralıklı noktalar üret, kamerayı yapıya çevir',
    duration: '35 dk',
    parts: ['Drone atölyesi (Görev)', 'GPS + pusula', 'Ön kamera'],
    goals: ['Bir merkez çevresindeki noktaları kutupsal koordinatla (R, a) hesaplamak', 'Konum ile yönelimi (burun yönü) ayrı ayrı denetlemek', 'Bir noktaya dönmek için atan2 ile yön açısını bulmak', 'İç içe döngülerle (yükseklik × yan) denetim planı kurmak'],
    world: { drone: { tab: 'mission', mission: 'kule' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Kule denetimi**.',
    steps: [
      { text: '**Kule denetimi** görevini örnek kodla çalıştır: drone 8 geçerli fotoğrafı çekip eve insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'kule' && m.ok && m.stars >= 3; }, why: 'İç döngü dört yanı (a = k·90°), dış döngü iki yüksekliği dolaşır; bak() her fotoğraftan önce kamerayı kuleye çevirir.' },
      { kind: 'calc', text: 'Kule (10, 15)’te, R = 7 m. **a = 90°** (kuzey) noktasının **y** koordinatı kaç?', unit: 'm', answer: 22, tol: 0.05, why: 'y = 15 + 7·sin 90° = 22; x = 10 + 7·cos 90° = 10.' },
      { kind: 'calc', text: 'Drone (17, 15)’te, kule (10, 15)’te. Kuleye bakmak için burun açısı kaç derece olmalı? (0 = doğu, 90 = kuzey)', unit: '°', answer: 180, tol: 0.5, why: 'atan2(15 − 15, 10 − 17) = atan2(0, −7) = 180°: batıya bak.' },
      { kind: 'predict', text: 'Koddan **bak(TX, TY)** satırını silersen ne olur?', options: ['Hiçbir şey; drone zaten kuleye bakar', 'Fotoğraflar gidiş yönüne bakar; geçerli fotoğraf sayısı düşer (0/8)', 'Drone kuleye çarpar', 'Fotoğraf çekilmez'], answer: 1, why: 'git() burnu gidiş yönüne çevirir: doğudan kuzeye giderken burun kuzeybatıya bakar, kule güneyde kalır.' },
    ],
    quiz: [
      { q: 'Merkezden R uzaklıkta, a açısındaki noktanın x’i nedir?', options: ['TX + R·sin a', 'TX + R·cos a', 'R·a', 'TX·cos a'], answer: 1, explain: 'Kutupsal → kartezyen: x = R·cos a, y = R·sin a (merkeze eklenerek).' },
      { q: 'Çok rotorlu drone için “gittiği yön” ile “baktığı yön” arasındaki ilişki?', options: ['Her zaman aynı', 'Bağımsız: yaw ayrı denetlenir', 'Her zaman zıt', 'Baktığı yön değiştirilemez'], answer: 1, explain: 'Drone yatma ile her yöne kayar; yaw ayrı bir eksendir.' },
      { q: 'İki komşu yan noktası arasında düz uçarken kuleye en çok ne kadar yaklaşılır (R = 7)?', options: ['7 m', '~5 m (R·cos 45°)', '0 m', '3,5 m'], answer: 1, explain: 'Kirişin ortası merkeze R·cos(45°) uzaklıktadır.' },
    ],
    summary: ['Merkez çevresi: x = TX + R·cos a, y = TY + R·sin a.', 'Konum ve yaw ayrıdır: fotoğraftan önce bak() ile kameraya yön ver.', 'Kirişler kuleye 0,71·R kadar yaklaşır: R’yi güvenli seç.'],
    further: 'Dört yan yerine 8 eşit açı ve üç yükseklik (5, 10, 15 m) kullan; 24 fotoğraflık bir “sarmal” plan yap. Süre ve pil (mAh) nasıl değişiyor?',
  },
  {
    id: 'l21-cati',
    level: 21,
    title: '21.13 Çatı takibi: lidar, ön sensör ve yerden yükseklik',
    tagline: 'Altındaki yüzeyi lidarla, öndeki duvarı ön sensörle gör; önce yüksel, sonra ilerle',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', 'Alt lidar', 'Ön ToF sensörü'],
    goals: ['İrtifa (kalkış noktasına göre) ile yerden yüksekliği (AGL) ayırmak', 'Altındaki yüzeyin yüksekliğini irtifa − lidar ile bulmak', 'Lidarın yalnız aşağıyı gördüğünü, basamaklar için ileriye bakmak gerektiğini anlamak', '“Önce yükseklik, sonra ilerleme” kuralıyla güvenli denetim yazmak'],
    world: { drone: { tab: 'mission', mission: 'cati' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Çatı takibi**.',
    steps: [
      { text: '**Çatı takibi** görevini örnek kodla çalıştır: drone yolun %75’inden fazlasında 1,5–4,5 m AGL’de kalsın ve piste insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'cati' && m.ok && m.stars >= 3; }, why: 'Lidar yüzeyi, ön sensör basamağı gösterir; yükseklik hatası büyükken ilerlemeyen drone kenarlarda bile bandın içinde kalır.' },
      { kind: 'calc', text: 'İrtifa **10 m**, lidar **3 m** okuyor. Altındaki çatı kaç metre yüksekliğinde?', unit: 'm', answer: 7, tol: 0.05, why: 'Yüzey = irtifa − lidar = 10 − 3 = 7 m (2. bina).' },
      { kind: 'predict', text: 'Koddan ön sensör (onMesafe) kısmını silip yalnız “yüzey + 3” yüksekliğinde uçarsan ne olur?', options: ['Aynı başarıyla biter', '2 m’lik çatıda 5 m’de uçarken 7 m’lik binanın duvarına çarpar', 'Daha hızlı ve daha iyi biter', 'Kalkamaz'], answer: 1, why: 'Lidar yeni binayı ancak üstüne gelince görür; 5 m’deki drone 7 m’lik duvara o andan önce çarpar.' },
    ],
    quiz: [
      { q: 'İrtifa ile yerden yükseklik (AGL) arasındaki fark nedir?', options: ['Aynı şeydir', 'İrtifa kalkış noktasına, AGL altındaki yüzeye göredir', 'AGL her zaman büyüktür', 'İrtifa lidarla ölçülür'], answer: 1, explain: 'Bina üstünde AGL küçülür, irtifa değişmez.' },
      { q: 'Neden ön sensör gerekir?', options: ['Lidar pahalı olduğu için', 'Lidar yalnız aşağıyı görür; yüksek bir basamağı ancak üstüne gelince fark eder', 'GPS için', 'Gerekmez'], answer: 1, explain: 'Basamağı önceden görmek için ileriye bakan bir sensör gerekir.' },
      { q: '“Önce yükseklik, sonra ilerleme” kuralı neyi önler?', options: ['Pil tüketimini', 'Tırmanırken/inerken ilerleyip AGL bandının dışına çıkmayı (ve çarpmayı)', 'GPS hatasını', 'Rüzgârı'], answer: 1, explain: 'Yükseklik hatası büyükken ilerlemek, kenarlarda bandın dışında yol almak demektir.' },
    ],
    summary: ['AGL = irtifa − yüzey; yüzey = irtifa − lidar.', 'Lidar aşağıyı, ön sensör ileriyi görür: basamak için ikisi birlikte.', 'Yükseklik hatası büyükken ilerleme.'],
    further: 'ADIM’ı 1,5’ten 3’e, hızı 1,5’ten 3 m/s’ye çıkar: yolun yüzde kaçı bantta kalıyor, süre ne kadar kısalıyor? Sonra AGL’yi 2 m yap; ön sensörün tetik mesafesini neden büyütmen gerekir?',
  },
  {
    id: 'l21-ikmal',
    level: 21,
    title: '21.14 Rüzgârda hava ikmali: sürüklenmeyi hesapla',
    tagline: 'Paket rüzgârla birlikte düşer: bırakma noktasını rüzgâra karşı kaydır',
    duration: '35 dk',
    parts: ['Drone atölyesi (Görev)', 'Anemometre (ruzgarX/Y)', 'Paraşütlü yük'],
    goals: ['Paraşütlü yükün düşüş süresini yükseklik ve iniş hızından hesaplamak', 'Sürüklenme = rüzgâr × süre bağıntısını kullanmak', 'Türbülanslı ölçümü ortalamayla yumuşatmak', 'Bırakmadan önce durmanın (ilk hız) önemini görmek'],
    world: { drone: { tab: 'mission', mission: 'ikmal' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Rüzgârda hava ikmali**.',
    steps: [
      { text: '**Rüzgârda hava ikmali** görevini örnek kodla çalıştır: paket hedefe 3 m’den yakın insin ve drone eve dönsün.', check: () => { const m = drone()?.mission; return m?.id === 'ikmal' && m.ok; }, why: 'Kod rüzgârı 4 s ortalayarak ölçer, düşüş süresini irtifa / 4 ile hesaplar ve bırakma noktasını rüzgâra karşı kaydırır.' },
      { kind: 'calc', text: 'Paket **16 m**’den bırakılıyor, paraşütle **4 m/s** iniyor. Rüzgâr doğuya **3 m/s**. Paket yaklaşık kaç metre doğuya sürüklenir? (t = h/4 al)', unit: 'm', answer: 12, tol: 0.05, why: 't = 16 / 4 = 4 s; sürüklenme = 3 × 4 = 12 m. Bırakma noktası hedefin 12 m batısı olmalı.' },
      { kind: 'predict', text: 'Rüzgâr kuzeye 2 m/s esiyor. Bırakma noktasını hedefin hangi yanına koymalısın?', options: ['Kuzeyine', 'Güneyine', 'Doğusuna', 'Tam üstüne'], answer: 1, why: 'Paket kuzeye sürüklenir; rüzgârın geldiği yöne, yani güneye kaydırarak bırakılır.' },
    ],
    quiz: [
      { q: 'Paraşütlü paketin sürüklenmesi neye bağlıdır?', options: ['Yalnız paketin ağırlığına', 'Rüzgâr hızı × düşüş süresine', 'Drone’un pilinin dolu olmasına', 'Hiçbir şeye'], answer: 1, explain: 'Paket havayla birlikte hareket eder: d ≈ w · t.' },
      { q: 'Anemometre okumasını neden ortalarız?', options: ['Hız için', 'Hamleler (türbülans) anlık değeri oynatır', 'Pil tasarrufu için', 'Gerekmez'], answer: 1, explain: 'Ortalama, gerçek ortalama rüzgâra yaklaşır.' },
      { q: 'Neden bırakmadan önce drone durdurulur?', options: ['Paket drone’un hızıyla başlar; hareket ek kayma yaratır', 'Motor soğusun diye', 'GPS için', 'Gerekmez'], answer: 0, explain: 'Paketin ilk yatay hızı drone’un hızıdır.' },
    ],
    summary: ['t ≈ h / iniş hızı; sürüklenme ≈ rüzgâr × t.', 'Bırakma noktası = hedef − rüzgâr · t (rüzgâra karşı).', 'Ölçümü ortala, bırakmadan önce dur.'],
    further: 'H’yi 12 ve 20 m yap: isabet nasıl değişiyor? Ortalama sayısını 40’tan 5’e indir: sonuçlar neden dağılıyor? Rüzgârı ölçmeyi bırakma noktasında tekrarlayıp ikinci bir düzeltme yap.',
  },
  // ------------------------------------------------------------------ 21.15 motor mikseri
  {
    id: 'l21-mikser',
    level: 21,
    title: '21.15 Motor mikseri: dört istek, dört motor',
    tagline: 'Gaz, yatış, yunuslama ve sapmayı motorlara dağıt; sınırda dengeyi koru',
    duration: '50 dk',
    parts: ['Arduino Uno', 'Dört potansiyometre', 'Dört LED ve direnç'],
    goals: ['Her motorun yatış, yunuslama ve sapma işaretini motorun yerinden ve dönüş yönünden bulmak', 'Karıştırma tablosunu bir dizi olarak yazıp dört motorun gazını hesaplamak', 'Motor sınıra dayanınca toplu gazdan vazgeçip farkı korumak'],
    setup: () => masaKod('Motor mikseri', MIKS_STUB),
    setupText: 'Dört pot: **Gaz** (A0), **Yatış** (A1), **Yunuslama** (A2), **Sapma** (A3). Dört LED, drone’a üstten bakınca motorların durduğu yerdedir: M1 ön sağ, M2 arka sağ, M3 arka sol, M4 ön sol. LED’in parlaklığı motorun gazıdır. Kodun karıştırma tablosu **boş**.',
    steps: [
      { text: 'Simülasyonu başlat. **Yatış** potu %75’te, yani pilot sağa yatmak istiyor. Seri ekrana bak: **dört motor da aynı**, drone yatmaz.', check: (x) => { const m = motor21(x); return m[0] > 5 && m.every((v) => v === m[0]) && pot21(x, 'Yatış') >= 65; }, why: 'Tablodaki bütün işaretler 0: istek okunuyor ama hiçbir motora ulaşmıyor. Dört motor eşit itince gövde dönmez.' },
      { kind: 'predict', text: 'Drone **sağa** yatacak. Hangi motorlar hızlanmalı?', options: ['Sağdakiler (M1 ve M2)', 'Soldakiler (M3 ve M4)', 'Öndekiler (M1 ve M4)', 'Çapraz duran M1 ve M3'], answer: 1, why: 'Sol taraf yukarı itilir, sağ taraf aşağı iner; gövde sağa yatar. Bir masanın sol ayaklarını kaldırınca masanın sağa eğilmesi gibi.' },
      { text: '**Kod görevi 1:** `MIKS` tablosunu doldur. Sütunlar: yatış (+ sağa), yunuslama (+ ileri), sapma (+ sağa). Sonra **Yatış %70**, **Yunuslama %65**, **Sapma %40** yap; dört motor dört ayrı değer almalı.', hint: 'Satır satır: M1 ön sağ `{-1, -1, 1}`, M2 arka sağ `{-1, 1, -1}`, M3 arka sol `{1, 1, 1}`, M4 ön sol `{1, -1, -1}`. İleri eğilmek için arka motorlar hızlanır. Sağa dönmek için saat yönünün tersine dönen M1 ve M3 hızlanır.', code: true, solution: MIKS_KIRP, check: (x) => { const p = potlar21(x); const h = MXP.mix(p); const m = motor21(x); return [p.yatis, p.yunus, p.sapma].every((v) => Math.abs(v - 50) >= 7) && Math.abs(h.taban - h.gaz) < 0.5 && m.every((v, i) => v != null && Math.abs(v - h.m[i]) <= 3); }, why: 'Tablonun her sütununda iki artı, iki eksi var. Bu yüzden istekler toplam gazı değiştirmez ve birbirine karışmaz.' },
      { kind: 'calc', text: 'Gaz **140**. İstekler PWM olarak: yatış **+30**, yunuslama **−20**, sapma **+10**. M3 (arka sol, işaretleri +, +, +) kaç PWM alır?', unit: '', answer: 160, tol: 0.01, why: '140 + 30 − 20 + 10 = 160. Yunuslama isteği eksi olduğu için (geri eğil) arka motorun gazı bu istekten azalır.' },
      { text: '**Gaz %100** ve **Yatış %100** yap, öteki iki potu ortala. Sol motorlar 255’te takılır. Sol ile sağ arasındaki farkın **128 yerine 64** kaldığını gör.', check: (x) => { const m = motor21(x); return pot21(x, 'Gaz') >= 95 && pot21(x, 'Yatış') >= 95 && m[3] === 255 && fark21(x) > 40 && fark21(x) < 80; }, why: 'Sol motorlardan 319 istendi, 255 verildi. Sağ motorlar 191’e indi. Yatış isteğinin yarısı kayboldu: drone tam gazda istediğin kadar yatamaz.' },
      { text: '**Kod görevi 2:** farkı koru. En çok isteyen motor 255’i aşıyorsa `taban` değerini düşür; en az isteyen 13’ün altına iniyorsa yükselt. Aynı pot konumunda fark **128** olmalı.', hint: '`float taban = gaz;` satırının altına: `if (taban + enCok > TAM) taban = TAM - enCok;` ve `if (taban + enAz < BOSTA) taban = BOSTA - enAz;`. `enCok` ile `enAz` yukarıda hesaplandı.', code: true, solution: MX_CODE, check: (x) => { const m = motor21(x); return pot21(x, 'Gaz') >= 95 && pot21(x, 'Yatış') >= 95 && m[3] >= 253 && fark21(x) >= 120; }, why: 'Toplu gaz 255’ten 191’e indi: drone biraz alçalır, ama yatış isteği tam uygulanır. Yükseklik sonra geri alınır; kaybedilen denge alınmaz.' },
      { text: 'Şimdi **Gaz %8** yap, Yatış %100’de kalsın. Gaz 20 iken bile sağ motorlar durmamalı ve **fark korunmalı**.', check: (x) => { const g = lastNum(x, /gaz:(\d+)/); const m = motor21(x); return g != null && g >= 5 && g < 40 && m[0] >= 13 && fark21(x) >= 120; }, why: 'Kod bu kez toplu gazı yükseltti. Buna **airmode** denir: gaz dipteyken de drone dönebilir. Yalnız gaz tam kapalıyken motorlar durur; yoksa yerdeki drone kendi kendine hızlanırdı.' },
    ],
    quiz: [
      { q: 'Drone ileri eğilecek. Hangi motorlar hızlanır?', options: ['Öndekiler', 'Arkadakiler', 'Sağdakiler', 'Hepsi'], answer: 1, explain: 'Arka taraf yükselir, burun aşağı iner ve itkinin bir bölümü ileri bakar.' },
      { q: 'Sağa sapma (olduğu yerde sağa dönme) nasıl elde edilir?', options: ['Sağdaki motorları durdurarak', 'Saat yönünün tersine dönen iki pervaneyi hızlandırarak; gövde tepkiyle saat yönünde döner', 'Bütün motorları hızlandırarak', 'Kuyruktaki dümenle'], answer: 1, explain: 'Pervaneyi saat yönünün tersine çeviren motor, gövdeyi saat yönünde iter. Bu tepki torkudur.' },
      { q: 'Motorlardan biri sınırı aşıyor. Neden toplu gazdan vazgeçilir, yatış isteğinden değil?', options: ['Pil tasarrufu için', 'Biraz alçalmak düzeltilir; yönünü denetleyemeyen drone devrilir', 'LED’ler yanmasın diye', 'Fark etmez'], answer: 1, explain: 'Denge kaybolursa itki yana döner ve drone düşer. Öncelik açıdadır.' },
    ],
    summary: ['Her motor: gaz ± yatış ± yunuslama ± sapma. İşaretler motorun yerinden ve dönüş yönünden gelir.', 'Tablonun her sütununun toplamı sıfırdır: istek toplam gazı değiştirmez.', 'Sınırda tek tek kırpmak isteği bozar. Toplu gazı kaydırmak farkı korur (airmode).'],
    further: 'Sağ ön motoru bozulmuş say: M1’i hep 0 yaz. Yalnız kalan üç motorla hangi isteklerin karşılanamadığını tabloda incele. İleri: altı motorlu (hexa) bir gövde için altı satırlık tabloyu kâğıtta yaz.',
  },
  // ------------------------------------------------------------------ 21.16 sensör füzyonu
  {
    id: 'l21-fuzyon',
    level: 21,
    title: '21.16 Sensör füzyonu: tümler filtre',
    tagline: 'Kayan jiroskop ile titreyen ivmeölçeri tek bir doğru açıda birleştir',
    duration: '55 dk',
    parts: ['Arduino Uno', 'MPU6050', 'Servo motor'],
    goals: ['Jiroskobun ve ivmeölçerin hatasını ayrı ayrı ölçmek', 'Tümler filtreyi tek satırla yazmak ve ALFA’nın zaman sabitini hesaplamak', 'ALFA büyüyünce titreşimin azalıp kaymanın arttığını görmek', 'Jiroskop sapmasını çalışırken kestirip düzeltmek'],
    setup: () => masaKod('Tümler filtre', FUZ_STUB),
    setupText: '**MPU6050** Uno’nun I²C uçlarında, açıyı gösteren **servo** 9 numarada. Sensör masada durur; sallanmayı (±20°), pervane titreşimini (±6°) ve jiroskop sapmasını (1,5 °/s) kod ekler. Böylece **gerçek açı bilinir** ve hata ölçülür. `aci` şimdilik yalnız jiroskobu topluyor.',
    steps: [
      { text: 'Simülasyonu başlat, seri ekranda `gercek` ile `tumler` değerlerini karşılaştır. **Aradaki fark 10°’yi geçene kadar** bekle. Servo da yavaşça bir yana kayar.', check: (x) => { const [g, a] = ['gercek', 'tumler'].map((n) => lastNum(x, new RegExp(`${n}:(-?[\\d.]+)`))); return g != null && a != null && Math.abs(a - g) > 10; }, why: 'Jiroskop açıyı değil dönüş hızını ölçer. Hızdaki 1,5 °/s’lik küçük yanlış her saniye toplanır ve hiç geri alınmaz.' },
      { kind: 'calc', text: 'Sapma **1,5 °/s**. Yalnız jiroskoba güvenen drone **40 saniye** sonra kaç derece yanlış açı okur?', unit: '°', answer: 60, tol: 0.02, why: '1,5 · 40 = 60°. Drone kendini düz sanırken devrilmiş olur.' },
      { kind: 'measure', text: 'Seri ekranda 5 saniyede bir gelen `RMS hata` satırına bak. **ivme** hatasını derece olarak yaz.', unit: '°', answer: (x) => rms21(x, 'ivme'), tol: 0.05, why: 'İvmeölçerin hatası büyümez, 3,5° dolayında kalır. Ama her okuma bir öncekinden kopuktur; bu açıyla sürülen motorlar titrer.' },
      { kind: 'predict', text: 'Jiroskobu hiç kullanmadan ivmeölçerin son yarım saniyesini ortalasak ne olur?', options: ['Hata sıfıra iner', 'Titreşim kaybolur ama açı geriden gelir; toplam hata büyür', 'Hiçbir şey değişmez', 'Açı kaymaya başlar'], answer: 1, why: 'Denedik: hata 3,6°’den 7,4°’ye çıkıyor. Ortalama titreşimi siler, ama sallanan gövdeyi geç izler. Hızlı değişimi bilen bir sensör gerekir: jiroskop.' },
      { text: '**Kod görevi 1:** `aci` satırını tümler filtreye çevir. Önce jiroskopla ilerle, sonra sonucu %2 oranında ivmeölçere yaklaştır. **RMS tumler 1,2°’nin altına** inmeli.', hint: '`aci = ALFA * (aci + jiroHiz * dt) + (1 - ALFA) * ivmeAci;`', code: true, solution: CF_CODE, check: (x) => { const r = rms21(x, 'tumler'); return kosul21(x) && r != null && r < 1.2; }, why: 'Her turda kayan hatanın %2’si silinir. Titreşimin de yalnız %2’si içeri girer. İki kusurlu sensörden, ikisinden de iyi bir açı çıkar.' },
      { kind: 'calc', text: 'ALFA = **0,98** ve döngü **0,01 s**. Filtrenin zaman sabiti τ = ALFA · dt / (1 − ALFA) kaç saniyedir?', unit: 's', answer: 0.49, tol: 0.02, why: '0,98 · 0,01 / 0,02 = 0,49 s. Bundan hızlı değişimde jiroskobun, yavaş değişimde ivmeölçerin sözü geçer.' },
      { text: 'ALFA’yı **0.995** yap ve yeni `RMS hata` satırını bekle. Titreşim azalır, ama **hata 1,8°’nin üstüne** çıkar.', check: (x) => { const r = rms21(x, 'tumler'); return /ALFA = 0?\.995;/.test(kod21(x)) && r != null && r > 1.8; }, why: 'τ iki saniyeye uzadı. Jiroskobun sapması silinmeden önce iki saniye birikiyor: 1,5 °/s · 2 s = 3° kalıcı hata.' },
      { text: '**Kod görevi 2:** ALFA’yı 0.98’e geri al. Filtre artık sapmanın kendisini de öğrensin: ivmeölçer hep aynı yönde düzeltme yapıyorsa jiroskop o kadar yanlıştır. 10 saniye sonra **RMS tumler 0,40°’nin altında** olmalı. SAPMA sabitini değiştirme.', hint: 'Yukarıya `const float KI = 0.5;` ve `float sapma = 0;` ekle. Filtre satırından önce `sapma += KI * (ivmeAci - aci) * dt;` yaz ve filtrede `jiroHiz` yerine `(jiroHiz + sapma)` kullan.', code: true, solution: FUZ_KEST, check: (x) => { const r = rms21(x, 'tumler'); return kosul21(x) && r != null && r < 0.4; }, why: '`sapma` yavaşça −1,5 °/s dolayına oturur ve jiroskobun kaymasını siler. Bu bir **integral** terimidir; 21.4’teki PID dersinin I terimiyle aynı fikir.' },
    ],
    quiz: [
      { q: 'Jiroskop ne ölçer?', options: ['Açıyı', 'Dönüş hızını; açı bunun toplanmasıyla bulunur', 'Yerçekiminin yönünü', 'Kuzeyi'], answer: 1, explain: 'Hız okumasındaki küçük bir kayma toplandıkça büyür.' },
      { q: 'ALFA 0,98’den 0,995’e çıkınca ne olur?', options: ['Titreşim azalır, jiroskop kaymasından kalan hata büyür', 'İkisi de azalır', 'Titreşim artar', 'Yalnız kod yavaşlar'], answer: 0, explain: 'ALFA büyüdükçe filtre jiroskoba daha uzun süre güvenir.' },
      { q: 'İvmeölçer hangi açıyı hiç gösteremez?', options: ['Yatışı', 'Yunuslamayı', 'Sapmayı (yatay düzlemde dönmeyi)', 'Üçünü de gösterir'], answer: 2, explain: 'Drone düz dururken kendi çevresinde dönerse yerçekiminin yönü değişmez. Bunun için pusula gerekir.' },
    ],
    summary: ['Jiroskop: pürüzsüz ama kayar. İvmeölçer: titrer ama kaymaz.', 'Tümler filtre: açı = α · (açı + hız · dt) + (1 − α) · ivme açısı.', 'τ = α · dt / (1 − α). Büyük τ titreşimi, küçük τ kaymayı azaltır.', 'Sapmayı integralle öğrenen filtre ikisini birden azaltır.'],
    further: 'KI değerini 0.2 ve 2.0 yap; sapmanın öğrenilme süresini ve hatayı karşılaştır. Gerçek kartta `SANAL = false` yapıp sensörü elinle salla ve masaya parmağınla vur: ivmeölçerin açısı sıçrar, filtrenin açısı sıçramaz.',
  },
  // ------------------------------------------------------------------ 21.17 fotoğraf haritalama
  {
    id: 'l21-harita',
    level: 21,
    title: '21.17 Fotoğraf haritalama: iz, bindirme ve hız',
    tagline: 'Kameranın yerdeki izinden şerit sayısına, çekim aralığına ve hıza',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)', 'Aşağı bakan kamera', 'GPS'],
    goals: ['Karenin yerde kapladığı alanı ve pikselin boyunu yükseklikten hesaplamak', 'Bindirme payından çekim aralığını ve şerit aralığını bulmak', 'Bir noktanın kaç karede görüneceğini kestirmek', 'Bindirme, süre ve ayrıntı arasında seçim yapıp sonucu ölçmek'],
    world: { drone: { tab: 'mission', mission: 'harita' } },
    setupText: 'Bu ders devre kurmaz: **Drone atölyesini aç** → **Görev** sekmesi → **Arazi haritalama**. Derste yazan ölçümler 5" Freestyle (4S) tasarımıyla alındı. İlk koda dönmek için kod bölmesindeki **Örnek kod** düğmesine bas.',
    steps: [
      { text: '**Arazi haritalama** görevinin örnek kodunda `ONDE = 0.70` yerine **`ONDE = 0.30`** yaz ve çalıştır. Alanın her yeri fotoğraflanır ama görev **başarısız** olur.', check: () => { const m = gorev('harita'); return !!m && !m.ok && m.score > 50; }, why: `Art arda kareler yalnız %30 bindi. Alanın hepsi görüldü, ama 3B model için gereken üç görüş alanın ancak ${yuzdede(OLC21.harita.onde['0.30'].c3)} var. “Fotoğrafı var” ile “ölçülebilir” aynı şey değildir.` },
      { kind: 'calc', text: 'Kameranın algılayıcısı **13,2 mm** geniş ve bu genişlikte **5472 piksel** var. Odak uzaklığı **11 mm**. **8 m** yükseklikten bir piksel yerde kaç **mm** kaplar?', unit: 'mm', answer: 1.75, tol: 0.03, why: 'Yerdeki genişlik 8 · 13,2 / 11 = 9,6 m. Bunu 5472 piksele böl: 9600 mm / 5472 ≈ 1,75 mm. Bundan küçük bir taş fotoğrafta tek bir noktadır.' },
      { kind: 'calc', text: 'Kare gidiş yönünde yerde **0,8 · H** yer kaplıyor. **H = 8 m** ve öndeki bindirme **%75** ise drone kaç metrede bir fotoğraf çekmeli?', unit: 'm', answer: 1.6, tol: 0.03, why: 'Kare boyu 0,8 · 8 = 6,4 m. %75’i önceki kareyle ortak olacağına göre yeni görülen bölüm %25’tir: 6,4 · 0,25 = 1,6 m.' },
      { kind: 'predict', text: 'Görev, yan bindirme (`YANDA`) **0,10** iken de geçiyor. Gerçek bir haritalama uçuşunda bu neden yine de kötü bir seçimdir?', options: ['Kamera daha çok ısınır', 'İki şeridi birbirine bağlayan ortak nokta çok az kalır; şeritler modelde birbirine göre kayabilir ya da eğilebilir', 'Drone daha uzun uçar', 'Kötü değildir; görev geçiyorsa yeterlidir'], answer: 1, why: 'Görev yalnız “her nokta kaç karede görüldü?” diye sayar. Gerçek yazılım kareleri ortak noktalardan birbirine diker. Şeritler arasındaki dar kenarda ortak nokta azsa dikiş gevşek olur; rüzgârda biraz kayan bir şerit de arada boşluk bırakır.' },
      { kind: 'calc', text: 'Alan **20 m** derin. **H = 10,5 m** ve **YANDA = 0,45** seçtin; kare yana **1,2 · H** genişliğinde. Örnek koddaki formülle, `(int)(20 / aralik) + 1`, kaç şerit çıkar?', unit: 'şerit', answer: 3, tol: 0.01, why: 'aralık = 1,2 · 10,5 · 0,55 = 6,93 m. 20 / 6,93 = 2,89; tam sayı bölümü 2, bir fazlası 3. H = 10 ve 0,55 ile aralık 5,4 m’ydi ve 4 şerit gerekiyordu.' },
      { text: '**Kod görevi:** örnek kod 83 saniye sürüyor. Yan bindirmeyi **en az 0,45** tutarak görevi **75 s’den kısa** sürede ve **en az 98 puanla** bitir.', hint: 'Bir şerit eksilt: `H` 10,5 ve `YANDA` 0,45. H’yi 11 yapma: 11 m’nin üstünde çekilen kare sayılmaz ve drone irtifada birkaç santimetre oynar. `hizAyarla(5)` da birkaç saniye kazandırır.', check: () => { const m = gorev('harita'); return !!m && m.ok && m.score >= 98 && m.t < 75 && kodSayi('harita', 'YANDA') >= 0.45; }, why: `Dört şerit üçe indi: ölçülen süre ${virg(OLC21.harita.coz.t, 0)} s, alanın ${yuzde(OLC21.harita.coz.c3)} en az üç karede. H = 11 ile çekilen ${OLC21.harita.tavan.cek} karenin yalnız ${OLC21.harita.tavan.n}’si sayıldı: sınırda çalışan bir plan, ölçüm hatası kadar pay ister.` },
    ],
    quiz: [
      { q: 'Uçuş yüksekliğini iki katına çıkarırsan bir pikselin yerdeki boyu ne olur?', options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar', 'Dört katına çıkar'], answer: 2, explain: 'Yerdeki boy yükseklikle doğru orantılıdır. Dört katına çıkan şey, karenin kapladığı alandır.' },
      { q: 'Öndeki bindirme %80. Şeridin ortasındaki bir nokta aynı şeritte yaklaşık kaç karede görünür?', options: ['2', '3', '5', '8'], answer: 2, explain: 'Drone her karede kare boyunun %20’si kadar ilerler. Nokta karenin içinde 1 / 0,20 = 5 kare boyunca kalır.' },
      { q: '3B model için neden aynı noktayı farklı yerlerden görmek gerekir?', options: ['Renkler daha doğru çıksın diye', 'Yükseklik, noktanın iki karedeki kaymasından hesaplanır; tek kare yalnız yönü verir', 'Fotoğraflar daha az yer kaplar', 'Pil daha az harcanır'], answer: 1, explain: 'Tek fotoğrafta uzaktaki büyük taş ile yakındaki küçük taş aynı görünür. İki farklı yerden bakınca yakın olan daha çok kayar.' },
    ],
    summary: ['Kare yerde h ile orantılı yer kaplar: 0,8·h boyunda, 1,2·h eninde. Piksel boyu da h ile büyür.', 'Çekim aralığı = 0,8·h·(1 − ön bindirme); şerit aralığı = 1,2·h·(1 − yan bindirme).', 'Bir nokta aynı şeritte 1/(1 − ön bindirme) karede görünür.', 'Şerit sayısı süreyi belirler; yan bindirme ise şeritleri birbirine bağlar.'],
    further: 'Şeritleri doğu–batı yerine güney–kuzey yönünde uçan kodu yaz. Önce kâğıtta kaç şerit ve kaç dönüş gerektiğini hesapla, sonra süreyi ölç. İleri: aynı alanı iki kez, birbirine dik şeritlerle tara; en az üç karede görülen alan nasıl değişiyor?',
  },
  // ------------------------------------------------------------------ 21.18 rota en iyileme
  {
    id: 'l21-enkisa',
    level: 21,
    title: '21.18 En kısa tur: en yakın komşu ve 2-opt',
    tagline: 'Yedi durağı hangi sırayla gezmeli, süreyi asıl ne belirler?',
    duration: '50 dk',
    parts: ['Drone atölyesi (Görev)', 'Paket bırakma düzeneği', 'GPS'],
    goals: ['Bütün sıraları denemenin neden kısa sürede olanaksızlaştığını göstermek', 'En yakın komşu yöntemini ve 2-opt düzeltmesini elle uygulamak', 'Çaprazlaşan iki yolu açmanın turu her zaman kısalttığını kanıtlamak', 'Görev süresini yol ve durak payına ayırıp nereden kazanılacağını bulmak'],
    world: { drone: { tab: 'mission', mission: 'dagitim' } },
    setupText: 'Bu ders devre kurmaz: **Drone atölyesini aç** → **Görev** sekmesi → **Çok duraklı dağıtım**. Ölçümler 5" Freestyle (4S) tasarımıyla alındı. İlk koda dönmek için kod bölmesindeki **Örnek kod** düğmesine bas.',
    steps: [
      { text: '**Çok duraklı dağıtım** görevinde `int d = tur[k];` satırını **`int d = k;`** yap ve çalıştır. Drone siparişleri geldiği sırayla dağıtır: görev biter ama puan **75’in altında** kalır.', check: () => { const m = gorev('dagitim'); return !!m && m.ok && m.score < 75; }, why: `Aynı yedi kapı, aynı drone. Yol ${OLC21.dagitim.ornek.yol} m yerine ${OLC21.dagitim.liste.yol} m oldu. Program en kısa turu yine hesapladı, ama uçuş onu kullanmadı.` },
      { kind: 'calc', text: 'Yedi durak kaç farklı sırayla gezilebilir? (Başlangıç ve bitiş hep ev.)', unit: 'sıra', answer: 5040, tol: 0.001, why: 'İlk durak için 7 seçenek, ikinci için 6, sonra 5… 7 · 6 · 5 · 4 · 3 · 2 · 1 = 5040. Bilgisayar bunu bir anda dener. 15 durakta sayı 1,3 trilyona çıkar.' },
      { kind: 'calc', text: 'Dört nokta, kenarı **10 m** olan bir karenin köşelerinde. Tur iki köşegenden ve iki kenardan geçiyor, yani kendini kesiyor. Çaprazı açıp karenin çevresinden dolaşırsan kaç metre kazanırsın?', unit: 'm', answer: 8.28, tol: 0.02, why: 'Kesişen tur: 2 · 14,14 + 2 · 10 = 48,28 m. Çevre: 4 · 10 = 40 m. Kesişen iki yol her zaman kesişmeyen iki yoldan uzundur; anlatımda kanıtı var.' },
      { text: 'Örnek koda dön. Şimdi aynı iki yöntemi **altı yeni durakla** dene; drone uçmasın, yalnız hesap yapsın. Duraklar: (1, 10), (24, 10), (13, 11), (10, 0), (5, 18), (22, 5). Seri ekranda **En yakın komşu** ve **2-opt sonrası** satırlarını karşılaştır.', hint: '`const int N = 6;` yap, altına ekle: `float yeniX[6] = {1, 24, 13, 10, 5, 22};` ve `float yeniY[6] = {10, 10, 11, 0, 18, 5};`. Döngüde `durakX(i)` yerine `yeniX[i]`, `durakY(i)` yerine `yeniY[i]` yaz. Uçmaması için `hizAyarla(5);` satırının üstüne `return;` ekle; çıktıyı görünce Durdur.', check: () => { const s = misSeri('dagitim'); const n = Number(s.match(/En yakın komşu: ([\d.]+)/)?.[1]); const o = Number(s.match(/2-opt sonrası: ([\d.]+)/)?.[1]); return Math.abs(n - turBoyu21(DURAK21, enYakin21(DURAK21))) < 0.1 && Math.abs(o - turBoyu21(DURAK21, ikiOpt21(DURAK21, enYakin21(DURAK21)).t)) < 0.1; }, why: `En yakın komşu ${virg(turBoyu21(DURAK21, enYakin21(DURAK21)), 1)} m, 2-opt sonrası ${virg(turBoyu21(DURAK21, ikiOpt21(DURAK21, enYakin21(DURAK21)).t), 1)} m. Görevin yedi durağında ise 2-opt yalnız 3 m kazandırır. Kazanç, durakların dizilişine bağlıdır.` },
      { kind: 'predict', text: 'En yakın komşu yöntemi yeni duraklarda neden bu kadar uzun bir tur buldu?', options: ['Uzaklıkları yanlış hesapladı', 'Her adımda yalnız bir sonrakine baktı; geride bıraktığı durağa sonunda uzaktan dönmek zorunda kaldı', 'Duraklar çok sık olduğu için', 'Eve dönüşü hesaba katmadığı için'], answer: 1, why: 'Yöntem evden 10 m doğudaki durağa gitti, batıdaki durağı arkada bıraktı ve oraya sonradan uzun bir yolla döndü. Bu tür yöntemlere **açgözlü** denir: her adım o an için en iyidir, toplam olmayabilir.' },
      { kind: 'calc', text: 'Drone görevde ortalama **6,3 A** çekiyor ve bir tur **119 s** sürüyor. Pil **1300 mAh**; güvenlik için yalnız **%70**’ini kullanacaksın. Bir şarjla kaç **tam** tur yapılır?', unit: 'tur', answer: 4, tol: 0.01, why: 'Tur başına 6,3 · 119 / 3,6 ≈ 208 mAh. Kullanılabilir 1300 · 0,70 = 910 mAh. 910 / 208 = 4,4: beşinci tura çıkarsan yarı yolda payını yersin, dört turda dur.' },
      { text: '**Kod görevi:** örnek kod 119 saniye sürüyor. Bütün paketleri bırakıp **115 s’den kısa** sürede eve dön ve **en az 85 puan** al.', hint: 'Tur zaten en kısa. Süre, duraklarda alçalıp yükselirken gidiyor: 7 m’den 3 m’ye ve geri. Uçuş yüksekliğini 6,2 m’ye indir (evler en çok 5 m), bırakma yüksekliğini 3,2 yap. 3,3 yapma: irtifa oynar, 3,5 m sınırı aşılır ve `teslimEt()` çalışmaz.', check: () => { const m = gorev('dagitim'); return !!m && m.ok && m.score >= 85 && m.t < 115; }, why: `Ölçülen süre ${virg(OLC21.dagitim.coz.t, 0)} s. Kazanç yoldan değil, yedi durakta 1’er metre az inip çıkmaktan geldi. En iyileme yaparken önce sürenin nereye gittiğini ölç, sonra en büyük parçaya dokun. Evlerin üstünde kalan 1,2 m, simülasyon için yeter; gerçekte daha büyük pay bırakılır.` },
    ],
    quiz: [
      { q: '2-opt bir adımda ne yapar?', options: ['İki durağı siler', 'Turun bir parçasını ters çevirir, kısaldıysa saklar', 'En uzak iki durağı birleştirir', 'Bütün sıraları dener'], answer: 1, explain: 'Parçayı ters çevirmek, turdaki iki yolu başka iki yolla değiştirmek demektir. Kısalmadıysa eski hâline döner.' },
      { q: '10 duraktan 11 durağa çıkınca denenecek sıra sayısı kaç katına çıkar?', options: ['1,1', '2', '10', '11'], answer: 3, explain: '11! = 11 · 10!. Her yeni durak sayıyı durak sayısıyla çarpar.' },
      { q: 'Tur hesabında son duraktan eve dönüş unutulursa ne olur?', options: ['Bir şey değişmez', 'Program evden uzakta biten turları iyi sanar', 'Program sonsuz döngüye girer', 'Paketler düşer'], answer: 1, explain: 'Hesaplanan uzunluk eksiktir. En kısa görünen tur, dönüşü eklenince en kısa olmayabilir.' },
    ],
    summary: ['n durağın n! sırası vardır; 10’dan sonra hepsini denemek hızla olanaksızlaşır.', 'En yakın komşu hızlı ama açgözlüdür; 2-opt kesişen yolları açarak turu kısaltır.', '2-opt’un bulduğu tur çoğunlukla en kısadır, ama her zaman değil.', 'Süre = yol / hız + durak sayısı · durak süresi. Önce büyük parçayı küçült.'],
    further: 'En yakın komşuyu evden değil, sırayla her duraktan başlat ve en kısa çıkan turu sakla. Derste kullanılan altı durakta 2-opt’suz ne kadar yaklaşıyorsun? İleri: drone bir seferde yalnız dört paket taşıyabilseydi duraklar iki tura nasıl bölünürdü?',
  },
  // ------------------------------------------------------------------ 21.19 parametrik eğri
  {
    id: 'l21-egri',
    level: 21,
    title: '21.19 Eğri üstünde uçmak: ışık gösterisi',
    tagline: 'Formülü yola, türevi hıza çevir; gökyüzüne kalp çiz',
    duration: '50 dk',
    parts: ['Drone atölyesi (Görev)', 'RGB LED', 'RTK GPS'],
    goals: ['Parametrik eğrinin ne olduğunu ve parametrenin zaman olmadığını açıklamak', 'Eğri üstündeki hızı türevden hesaplamak', 'Hızı sabit tutmak için parametre adımını ayarlamak', 'Düşey hız sınırına uyan bir hız planı yazıp denemek'],
    world: { drone: { tab: 'mission', mission: 'gosteri' } },
    setupText: 'Bu ders devre kurmaz: **Drone atölyesini aç** → **Görev** sekmesi → **Gece ışık gösterisi**. Ölçümler 5" Freestyle (4S) tasarımıyla alındı. İlk koda dönmek için kod bölmesindeki **Örnek kod** düğmesine bas.',
    steps: [
      { text: '**Gece ışık gösterisi** görevinde `u += HIZ * 0.05 / max(ds, 0.6);` satırını **`u += 0.02;`** yap ve çalıştır. Kalp yarım yamalak çıkar ve görev **başarısız** olur.', check: () => { const m = gorev('gosteri'); return !!m && !m.ok && m.score >= 40; }, why: `u eşit adımlarla artıyor, ama eğri üstündeki yol eşit artmıyor. Kalbin yanlarında hedef saniyede 3 metreden hızlı kaçtı, drone yetişemedi: kalbin yalnız ${yuzde(OLC21.gosteri.sabitDu.cizilen)} çizildi, sapma ${virg(OLC21.gosteri.sabitDu.sapma, 2)} m.` },
      { kind: 'calc', text: 'Drone `x = 4·cos(u)`, `y = 4·sin(u)` çemberini çiziyor (metre). u saniyede **0,5** artıyor. Drone kaç **m/s** ile uçar?', unit: 'm/s', answer: 2, tol: 0.02, why: 'Çemberde u bir artınca yarıçap kadar, 4 m yol alınır. 4 m · 0,5 /s = 2 m/s. Hız = (u başına yol) · (saniye başına u).' },
      { kind: 'calc', text: 'Kalbin çevresi **32,7 m**. Örnek kod eğri üstünde sabit **1,1 m/s** ile gidiyor. Işık kaç saniye yanar?', unit: 's', answer: 29.7, tol: 0.02, why: `32,7 / 1,1 = 29,7 s. Simülasyonda ölçülen ${virg(OLC21.gosteri.ornek.isik)} s: hız planı tutuyor.` },
      { kind: 'predict', text: '`HIZ = 1.7` yaparsan çizim bozulur. Drone yatayda bundan çok daha hızlı uçabildiğine göre neden?', options: ['LED yeterince parlak yanmaz', 'Kalbin yanları neredeyse diktir; orada düşey hız 1,7 m/s olur ve uçuş kartının alçalma ve yükselme sınırını aşar', 'GPS yavaş ölçer', 'Pil biter'], answer: 1, why: `Uçuş kartı 1,2 m/s’den hızlı alçalmaz, 1,5 m/s’den hızlı yükselmez. Hedef kaçınca drone köşeyi içeriden keser: sapma ${virg(OLC21.gosteri.ornek.sapma, 2)} m’den ${virg(OLC21.gosteri.hizli.sapma, 2)} m’ye çıktı.` },
      { kind: 'calc', text: 'Yolun bir bölümü yatayla **60°** açı yapıyor. Düşey hız en çok **1,2 m/s** olabiliyor. Eğri üstünde en çok kaç **m/s** ile gidebilirsin?', unit: 'm/s', answer: 1.386, tol: 0.02, why: 'Düşey hız = v · sin 60° = 0,866 · v. v = 1,2 / 0,866 = 1,39 m/s. Yatay bölümde sin 0° = 0’dır ve düşey sınır hiç etkilemez.' },
      { text: '**Kod görevi:** örnek kod 63 saniye sürüyor. Kalbi **54 s’den kısa** sürede ve ortalama sapmayı **0,18 m’nin üstüne çıkarmadan** çiz.', hint: 'Hızı her noktada yolun dikliğine göre seç: `float dikey = abs(dh) / 0.01 / ds;` düşey payı verir (0 yatay, 1 dik). `float v = min(2.0, 1.2 / max(dikey, 0.01));` sonra `u += v * 0.05 / max(ds, 0.6);`. Yalnız `HIZ` değerini büyütmek yetmez: süre düşerken sapma sınırı aşar.', check: () => { const m = gorev('gosteri'); const e = globalThis.__droneShop?.misRun?.shapeErr; return !!m && m.ok && m.t < 54 && e < 0.185; }, why: `Yatay bölümler hızlandı, dik bölümler sınırda kaldı: ışık ${virg(OLC21.gosteri.ornek.isik, 0)} s yerine ${virg(OLC21.gosteri.coz.isik, 0)} s yandı, sapma aynı kaldı. Hız planı yapmak, her noktada en dar sınırı bulup ona yaslanmaktır.` },
    ],
    quiz: [
      { q: 'Parametrik bir eğride u neyi gösterir?', options: ['Saniye olarak zamanı', 'Eğri üstünde nerede olduğunu söyleyen bir sayıyı', 'Drone’un hızını', 'Eğrinin uzunluğunu metre olarak'], answer: 1, explain: 'u bir adrestir. Bu adrese ne zaman gidileceğini kod belirler: aynı eğri yavaş da hızlı da gezilebilir.' },
      { q: 'Eğri üstünde u başına 5 m yol alınıyor ve hız 2 m/s olsun istiyorsun. u saniyede ne kadar artmalı?', options: ['0,4', '2,5', '5', '10'], answer: 0, explain: 'du/dt = v / (u başına yol) = 2 / 5 = 0,4.' },
      { q: 'Kalbin alt ucunda u başına yol sıfıra iner. Kod neden `max(ds, 0.6)` yazar?', options: ['Kalbi büyütmek için', 'Sıfıra bölmeyi ve u’nun birden sıçramasını önlemek için', 'Işığı söndürmek için', 'Pil tasarrufu için'], answer: 1, explain: 'ds sıfıra giderken v/ds çok büyür; u bir turda uzağa sıçrar ve eğrinin bir parçası atlanır. Alt sınır sıçramayı keser.' },
    ],
    summary: ['Parametrik eğri: x ve h, ortak bir u sayısının işlevidir. u zaman değildir.', 'Hız = |türev| · du/dt. Sabit hız için du/dt = v / |türev|.', 'Dik bölümde sınır düşey hızdır: v ≤ v_düşey / |sin θ|.', 'Uzun pozlamada yavaş gidilen yer parlak, hızlı gidilen yer soluk çıkar.'],
    further: 'Işığın çizgisi her yerde eşit parlak görünsün: LED parlaklığını hızla orantıla (`isik(255 * v / 2, …)`). İleri: `egriX` ve `egriH` işlevlerini sekiz rakamıyla değiştir (x = 5·sin(u), h = 10 + 3·sin(2u)) ve en yüksek düşey hızı önce hesapla, sonra ölç.',
  },
  // ------------------------------------------------------------------ 21.20 GPS'siz uçuş
  {
    id: 'l21-gpssiz',
    level: 21,
    title: '21.20 GPS’siz uçmak: duvara göre yön bulmak',
    tagline: 'Konum yoksa hız komutu ver, duvarı ölç, düzelt',
    duration: '55 dk',
    parts: ['Drone atölyesi (Görev)', 'ToF mesafe sensörü', 'Optik akış sensörü'],
    goals: ['Konum komutu ile hız komutunun farkını açıklamak', 'Hız ölçümündeki küçük hatanın konumda neden büyüdüğünü göstermek', 'Duvar uzaklığından yana kayma ve dönüş komutu üretmek', 'İleri hızı görüş mesafesine göre seçip kanyonu daha kısa sürede geçmek'],
    world: { drone: { tab: 'mission', mission: 'kanyon' } },
    setupText: 'Bu ders devre kurmaz: **Drone atölyesini aç** → **Görev** sekmesi → **GPS’siz kanyon geçişi**. Ölçümler 5" Freestyle (4S) tasarımıyla alındı. İlk koda dönmek için kod bölmesindeki **Örnek kod** düğmesine bas.',
    steps: [
      { text: '**GPS’siz kanyon geçişi** görevinde `K_DON = 22` değerini **0** yap ve çalıştır. Drone ortada kalmaya çalışır ama burnunu çevirmez; ilk virajda **duvara çarpar**.', check: () => { const m = gorev('kanyon'); return !!m && !m.ok && kodSayi('kanyon', 'K_DON') === 0; }, why: 'Yan ışınlar yalnız şu anki yeri söyler. Kanyonun nereye kıvrıldığını çapraz ışınlar önceden görür; onların ölçümünü kullanmayan drone viraja düz girer.' },
      { kind: 'predict', text: 'Kanyonda `hizVer(0, 0, 0, 0)` deyip 10 saniye beklersen ne olur? (Rüzgâr yok.)', options: ['Drone tam olduğu yerde kalır', 'Yavaşça bir yana kayar', 'Hemen yere iner', 'Kalkış noktasına döner'], answer: 1, why: `Uçuş kartı hızı ölçer ve sıfırlamaya çalışır, ama ölçümde küçük bir hata vardır. Simülatörde drone saniyede ${virg(OLC21.kanyon.kayma, 2)} m kaydı: 10 saniyede 1 metreden fazla. Hız sıfırlamak, yerinde kalmak demek değildir.` },
      { kind: 'calc', text: 'Sağ duvar **3,1 m**, sol duvar **1,9 m** uzakta. `K_YAN = 0.6`. Kod kaç **m/s** ile sağa kayma komutu verir?', unit: 'm/s', answer: 0.36, tol: 0.02, why: 'Ortadan kayma (3,1 − 1,9) / 2 = 0,6 m. Komut 0,6 · 0,6 = 0,36 m/s. Artı değer sağa demektir: geniş tarafa.' },
      { kind: 'calc', text: 'Sıfır hız komutundan sonra drone **0,45 s** aynı hızla gider, sonra **2,4 m/s²** ile yavaşlar. **3 m/s** ile giderken duruş yolu kaç metredir?', unit: 'm', answer: 3.225, tol: 0.02, why: `3 · 0,45 = 1,35 m gecikme yolu; 3² / (2 · 2,4) = 1,88 m fren yolu. Toplam 3,23 m; simülatörde ölçülen ${virg(OLC21.kanyon.fren[3], 2)} m. Sensör 4 m görür, yani pay çok azdır.` },
      { kind: 'calc', text: 'Önde **3,2 m** boşluk var. 2 m pay bırakıp **1,5 m/s²** ile yavaşlamayı hesaba katarsan hız en çok kaç **m/s** olmalı? `v = √(2 · a · (on − 2))`', unit: 'm/s', answer: 1.897, tol: 0.02, why: '√(2 · 1,5 · 1,2) = √3,6 = 1,90 m/s. Önü 4 m açıkken 2,45 m/s çıkar. Hız artık görüşe bağlıdır.' },
      { text: '**Kod görevi:** örnek kod 48,6 saniye sürüyor. İleri hızı `on` ölçümünden **karekök** ile hesapla ve kanyonu **42 s’den kısa** sürede, duvara **1 m’den fazla** yaklaşmadan geç.', hint: '`float v = on < 3 ? …` satırını değiştir: `float v = constrain(sqrt(2 * 1.5 * max(on - 2.0, 0.0)), 0.8, 2.6);`. `max` eksi sayının karekökünü önler. Alt sınır 0,8 drone’un virajda durup kalmasını, üst sınır 2,6 fazla hızlanmasını engeller.', check: () => { const m = gorev('kanyon'); return !!m && m.ok && m.t < 42 && globalThis.__droneShop?.misRun?.near > 1 && /sqrt\s*\(/.test(misKod('kanyon')); }, why: `Süre ${virg(OLC21.kanyon.ornek.t)} s’den ${virg(OLC21.kanyon.coz.t)} s’ye indi. Drone düz bölümde hızlı, viraja girerken yavaş: önündeki boşluk kısaldıkça hız kendiliğinden düşüyor.` },
    ],
    quiz: [
      { q: '`git(x, y, h)` ile `hizVer(ileri, sag, yukari, donus)` arasındaki temel fark nedir?', options: ['Biri hızlı, öteki yavaştır', '`git` bir yere varmayı ister ve konum bilgisi gerektirir; `hizVer` bir hızı tutmayı ister ve yeni komuta kadar sürer', '`hizVer` yalnız yukarı çalışır', 'Fark yoktur'], answer: 1, explain: 'Konum bilinmiyorsa “şuraya git” anlamsızdır. Hız komutu konum istemez, ama kod durursa drone o hızla gitmeyi sürdürür.' },
      { q: 'Hız ölçümünde sabit 0,1 m/s hata var ve hiçbir duvar görünmüyor. 60 saniye sonra konum hatası ne olur?', options: ['0,1 m', '0,6 m', '6 m', '60 m'], answer: 2, explain: 'Hata her saniye birikir: 0,1 · 60 = 6 m. Duvar ölçümü bu birikmeyi durdurur, çünkü her ölçüm konumu yeniden verir.' },
      { q: 'Sis yüzünden sensörün menzili 4 m’den 2,5 m’ye düştü. İleri hız ne olmalı?', options: ['Aynı kalmalı', 'Düşmeli, çünkü duruş yolu görüşten kısa olmalı', 'Artmalı', 'Hız ile menzilin ilgisi yok'], answer: 1, explain: 'Gördüğün yerin içinde durabilmelisin. Bu kural sürücüler için de aynıdır: siste yavaşla.' },
    ],
    summary: ['GPS yoksa konum komutu çalışmaz; hız komutu ve çevre ölçümü kullanılır.', 'Hız hatası birikerek konum hatası olur; duvar ölçümü bu birikmeyi durdurur.', 'Yan ışınlar yeri, çapraz ışınlar yönü, ön ışın hızı belirler.', 'Duruş yolu = v · gecikme + v² / (2a). Bu yol görüş mesafesinden kısa olmalıdır.'],
    further: 'Yüksekliği de kendin tut: `float h = mesafe();` oku ve `hizVer`’in üçüncü değerini `constrain(2.5 - h, -0.5, 0.5)` yap. İleri: iki yan duvardan yalnız birini kullanan bir “duvar izleme” kodu yaz ve sağ duvara 1,5 m’den uç.',
  },
  // ------------------------------------------------------------------ 21.21 güvenlik ve kurallar
  {
    id: 'l21-kural',
    level: 21,
    title: '21.21 Güvenli uçuş ve İHA kuralları',
    tagline: 'Düşen drone ne kadar tehlikeli? Uçmadan önce neyi denetlersin?',
    duration: '50 dk',
    parts: ['Drone atölyesi (Görev)', 'Uçuş öncesi kontrol listesi'],
    goals: ['Düşen bir drone’un çarpma hızını ve enerjisini hesaplamak', 'Yasak bölgeye neden pay bırakılması gerektiğini göstermek', 'Dönüş için pil payı hesaplamak', 'Koşullar uygun değilse kalkmayan bir ön denetim kodu yazmak'],
    world: { drone: { tab: 'mission', mission: 'yasak' } },
    setupText: '**Kurallar değişir.** Gerçek uçuştan önce SHGM’nin güncel talimatını ve İHATTYS haritasını kontrol et. Bu ders devre kurmaz: **Drone atölyesini aç** → **Görev** sekmesi → **Yasak bölgeler**. Ölçümler 5" Freestyle (4S) tasarımıyla alındı. İlk koda dönmek için **Örnek kod** düğmesine bas.',
    steps: [
      { text: '**Yasak bölgeler** görevinde `PAY = 1.5` değerini **0** yap ve çalıştır. Plan bölgelerin dışından geçer, ama uçuş **yasak bölgeye girer** ve puan 0 olur.', check: () => { const m = gorev('yasak'); return !!m && !m.ok && /Yasak bölgeye girildi/.test(m.text ?? ''); }, why: 'Çizilen yol ile uçulan yol aynı değildir: GPS birkaç desimetre yanılır, drone köşede biraz taşar. Sınırın tam kenarından plan yaparsan bu küçük fark ihlal olur.' },
      { text: 'Örnek koda dön. `kalkis(10);` satırının altına **`motorKapat(); bekle(4000);`** ekle ve çalıştır. Sonuç satırındaki **çarpma hızını** oku.', check: () => { const r = globalThis.__droneShop?.misRun; return r?.id === 'yasak' && /Sert çarpma/.test(r.result?.text ?? '') && /motorKapat\s*\(/.test(misKod('yasak')); }, why: `10 m’den düşen 0,56 kg’lık drone yere ${virg(OLC21.yasak.dusus.fs5[10])} m/s ile çarptı. Hava olmasaydı 14,0 m/s olurdu. Motorun durması için kod hatası, kopan bir kablo ya da boş bir pil yeter.` },
      { kind: 'calc', text: 'Kütle **0,56 kg**, çarpma hızı **11,8 m/s**. Çarpma enerjisi kaç **J**’dür? `E = ½ · m · v²`', unit: 'J', answer: 39, tol: 0.02, why: '0,5 · 0,56 · 11,8² = 39 J. Karşılaştır: 2 kg’lık bir çekiç 2 metreden başına düşerse aynı enerjiyi taşır (2 · 9,81 · 2 = 39 J).' },
      { kind: 'predict', text: 'Aynı drone 10 m yerine **120 m**’den düşerse çarpma hızı ne olur?', options: ['12 kat artar', 'Yaklaşık 3,5 kat artar', 'Yaklaşık 1,4 kat artar, sonra artmaz: hava direnci ağırlığa eşit olur', 'Azalır'], answer: 2, why: `Hız arttıkça hava direnci hızın karesiyle büyür. ${virg(vSon21(DUS21.fs5))} m/s’de direnç ağırlığa eşit olur ve drone artık hızlanmaz. Buna son hız denir. Enerji yine de iki katına çıkar: ${virg(0.5 * DUS21.fs5.m * vSon21(DUS21.fs5) ** 2, 0)} J.` },
      { kind: 'calc', text: 'Drone havaya göre **12 m/s** uçuyor. **900 m** uzaktasın ve eve dönüş yolunda **5 m/s** karşı rüzgâr var. Dönüş kaç **saniye** sürer?', unit: 's', answer: 128.6, tol: 0.02, why: 'Yere göre hız 12 − 5 = 7 m/s. 900 / 7 = 129 s. Gidişte aynı rüzgâr arkadandı: 900 / 17 = 53 s. “Pilin yarısı bitince dönerim” diyen, dönüşe yetmeyen bir pille kalır.' },
      { text: '**Kod görevi, 1. bölüm:** kalkıştan önce pili ve rüzgârı denetleyen `ucusaHazir()` işlevini yaz. Sınamak için sınırı bilerek imkânsız yap: `EN_AZ_PIL = 101`. Seri ekranda **KALKMA** yazmalı ve drone yerde kalmalı.', hint: '`void setup()` satırının üstüne: `const int EN_AZ_PIL = 101;`, `const float EN_COK_RUZGAR = 8;` ve `bool ucusaHazir() { float rx = ruzgarX(), ry = ruzgarY(); if (pil() < EN_AZ_PIL) return false; if (sqrt(rx * rx + ry * ry) > EN_COK_RUZGAR) return false; return true; }`. `hizAyarla(4);` satırının üstüne: `if (!ucusaHazir()) { Serial.println("KALKMA"); return; }` ve `Serial.println("HAZIR");`. Yazıyı görünce Durdur.', check: () => { const r = globalThis.__droneShop?.misRun; return misSeri('yasak').includes('KALKMA') && denetimVar() && !r.trail.some((p) => p.h > 1); }, why: 'Hiç “hayır” demeyen bir denetim işe yaramaz. Bu yüzden önce ret yolunu sınadın. Aynı alışkanlık gerçek uçakta da vardır: uyarı lambaları kalkıştan önce bilerek yakılıp denenir.' },
      { text: '**2. bölüm:** `EN_AZ_PIL = 60` yap ve çalıştır. Seri ekranda **HAZIR** yazmalı, drone yasak bölgelere girmeden piste **inmeli**.', hint: 'Yalnız sınırı değiştir. `KALKMA` yazıyorsa koşulun yönünü denetle: pil sınırdan **küçükse** ret, rüzgâr sınırdan **büyükse** ret.', check: () => { const m = gorev('yasak'); const s = misSeri('yasak'); return !!m && m.ok && s.includes('HAZIR') && !s.includes('KALKMA') && denetimVar(); }, why: 'Denetim iki satırdır ve bir kaza önler. Gerçekte listeye pervane, gövde, konum alıcısı, çevredeki insanlar ve uçuş izni de girer; onları kod göremez, sen bakarsın.' },
    ],
    quiz: [
      { q: 'Düşen drone neden sonsuza kadar hızlanmaz?', options: ['Yerçekimi azalır', 'Hava direnci hızla büyür ve sonunda ağırlığa eşit olur', 'Pil biter', 'Pervaneler onu durdurur'], answer: 1, explain: 'Direnç hızın karesiyle artar. Ağırlığa eşit olunca net kuvvet sıfırdır ve hız sabit kalır: son hız.' },
      { q: 'Uçuş planında yasak bölgeye neden pay bırakılır?', options: ['Yol kısalsın diye', 'Konum hatası ve taşma uçulan yolu çizilenden kaydırdığı için', 'Pil daha hızlı dolsun diye', 'Pay gereksizdir'], answer: 1, explain: 'Pay, hataların toplamından büyük olmalıdır. Çok büyük pay ise geçitleri kapatır ve yolu uzatır.' },
      { q: 'Bir drone kuralını internette bir videoda duydun. Uçmadan önce ne yaparsın?', options: ['Videoya güvenirim', 'SHGM’nin güncel talimatından ve İHATTYS haritasından doğrularım', 'Drone küçükse kural yoktur', 'Komşuma sorarım'], answer: 1, explain: 'Kurallar değişir ve videolar eskir. Resmî kaynağı uçuş gününde kontrol etmek pilotun işidir.' },
    ],
    summary: ['Düşen drone son hıza yaklaşır; enerjisi ½·m·v² olur ve kütleyle doğru orantılıdır.', 'Yasak bölgeye, konum hatası ile taşmanın toplamından büyük bir pay bırak.', 'Dönüş süresi yere göre hızla hesaplanır: rüzgârı çıkar, pilden pay ayır.', 'Uçuş öncesi denetim “hayır” diyebilmelidir. Kuralları uçuş gününde resmî kaynaktan kontrol et.'],
    further: 'Denetime üçüncü bir koşul ekle: hedef yasak bölgedeyse kalkma (`yasakMi(HX, HY, PAY)`). Sonra `ucusaHazir()` işlevinin **neden** ret verdiğini Serial’e yazmasını sağla. İleri: uçuşta her ara noktada `pil()` oku ve sınırın altına inince `eveDon()` çağır.',
  },
];
