// Tamir Atölyesi — Regülatör arızası: besleme yok veya yanlış
import { svg, line, text, small, box, tick, probe, gnd, ic, ind } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
// Örnek 1: 7805, 12 V giriş, 0,5 A — soğutucu seçimi
const ex1 = { Vin: 12, Vout: 5, I: 0.5, Ta: 40, Tj: 100, Rjc: 5, Rcs: 0.5, Rja: 50 };
ex1.P = (ex1.Vin - ex1.Vout) * ex1.I;
ex1.TjBare = ex1.Ta + ex1.P * ex1.Rja;
ex1.Rtot = (ex1.Tj - ex1.Ta) / ex1.P;
ex1.Rsa = ex1.Rtot - ex1.Rjc - ex1.Rcs;

// Örnek 2: AMS1117-3.3, 5 V ve 3,7 V girişte
const ex2 = { Vin: 5, Vout: 3.3, I: 0.3, Rja: 90, Ta: 40, Vdo: 1.2, Vbat: 3.7 };
ex2.P = (ex2.Vin - ex2.Vout) * ex2.I;
ex2.Tj = ex2.Ta + ex2.P * ex2.Rja;
ex2.VoutBat = Math.min(ex2.Vout, ex2.Vbat - ex2.Vdo);

// Örnek 3: doğrusal ile buck karşılaştırması, 12 V → 5 V, 1 A
const ex3 = { Vin: 12, Vout: 5, I: 1, eta: 0.9 };
ex3.Plin = (ex3.Vin - ex3.Vout) * ex3.I;
ex3.Pout = ex3.Vout * ex3.I;
ex3.PinBuck = ex3.Pout / ex3.eta;
ex3.Pbuck = ex3.PinBuck - ex3.Pout;
ex3.IinBuck = ex3.PinBuck / ex3.Vin;
ex3.etaLin = (ex3.Vout / ex3.Vin) * 100;

// Ayarlı regülatör bölücüsü (LM317): Vout = 1,25 · (1 + R2/R1)
const adj = { Vref: 1.25, R1: 240, R2: 720 };
adj.Vout = adj.Vref * (1 + adj.R2 / adj.R1);
adj.R2drift = 820;
adj.VoutDrift = adj.Vref * (1 + adj.R2drift / adj.R1);

// Hesap aracı için regülatör tipleri: [düşüm gerilimi V, toplam ısıl direnç °C/W]
const TYPES = {
  to220: { name: '7805, TO-220, soğutucusuz', vdo: 2.0, rth: 50 },
  to220hs: { name: '7805, TO-220 + 10 °C/W soğutucu', vdo: 2.0, rth: 5 + 0.5 + 10 },
  sot223: { name: 'AMS1117, SOT-223 (az bakır)', vdo: 1.2, rth: 90 },
  to92: { name: '78L05, TO-92', vdo: 1.7, rth: 200 },
};

export default {
  sections: [
    // ============================================================ 1
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Bir kontrol kartındaki mikrodenetleyici, sensörler, ekran ve iletişim entegreleri çoğunlukla 5 V ya da 3,3 V ile çalışır. Bu gerilimleri daha yüksek bir besleme hattından (9 V, 12 V, 24 V, 5 V USB) üreten parça **gerilim regülatörüdür**. Regülatör bozulunca kartın "beyni" beslenemez; arıza çoğu zaman böyle anlatılır: "Adaptör sağlam, ama cihazın hiçbir ışığı yanmıyor", "ekran açılıyor ama hemen donuyor", "cihaz çalışıyor ama regülatör elle tutulmayacak kadar sıcak", "bir parçası değişti, şimdi 3,3 V hattında 5 V görünüyor", "pille çalışınca kendi kendine resetliyor".' },
        { p: 'Regülatör arızası dört tabloyla gelir:' },
        {
          list: [
            '**Çıkış yok (0 V)**: Regülatörün içi açık devre olmuş, ya da girişine gerilim gelmiyor, ya da yükte kısa devre var ve regülatör korumaya girmiş. Kart tamamen ölüdür.',
            '**Çıkış düşük**: 5 V yerine 3,8 V, 3,3 V yerine 2,6 V. Giriş gerilimi düşük (düşüm/dropout), yük aşırı akım çekiyor, regülatör aşırı ısınıp termal korumaya giriyor ya da geri besleme direnci değer kaçırmış.',
            '**Çıkış yüksek (çıkış = giriş)**: Regülatörün içindeki geçiş transistörü kısa devre olmuştur ya da ayarlı tipte geri besleme yolu açılmıştır. **En tehlikeli** durum: 3,3 V entegrelere 5 V ya da 12 V gider, onları da yakar.',
            '**Kararsız çıkış / salınım**: Çıkış kondansatörü kurumuş, yanlış tip ya da kopmuş; regülatör salınım yapar. Cihaz rastgele resetlenir, ses devrelerinde vızıltı olur, ADC ölçümleri titrer.',
          ],
        },
        { h: 'İlk gözlem' },
        { p: 'Enerji vermeden önce bak: regülatörün gövdesinde çatlak, kabarma, yanık izi var mı? TO-220 kılıflı 7805 ya da LM317’nin soğutucusuyla arasındaki termal ped/macun kurumuş mu? SMD AMS1117’nin (SOT-223) etrafındaki kart rengi koyulaşmış mı? Giriş ve çıkış kondansatörleri şişmiş ya da sızmış mı? Hazır buck modüllerinde (LM2596, MP1584 tipi) bobin kararmış, Schottky diyot (SS34 gibi) çatlamış mı?' },
        { p: 'Sonra burnuna ve dokunma duyuna güven: enerji verip kısa süre sonra kestiğinde regülatör çok ısınıyorsa yük tarafında kısa devre ya da aşırı akım vardır; tamamen soğuksa ya girişi yoktur ya da içi açıktır. Bu basit ayrım, ölçümde nereden başlayacağını söyler.' },
        { p: 'Yukarıdaki **3B tezgâhta** regülatörün üç bacağının sırayla nasıl ölçüldüğünü izle. **🔬 Simülatörde dene** düğmesiyle 7805 regülatör devresinde açık devre olmuş regülatörü ölçerek bulabilirsin.' },
      ],
    },

    // ============================================================ 2
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { h: 'Doğrusal (lineer) regülatör nasıl çalışır?' },
        { p: '7805, 7812, LM317, AMS1117 gibi doğrusal regülatörler, giriş ile çıkış arasına seri bağlı bir **geçiş transistörünü** ayarlı bir direnç gibi kullanır. İçerdeki referans (ör. 1,25 V bandgap) ile çıkışı karşılaştırır ve fazla gerilimi transistörün üstünde ısıya çevirir. Bu yüzden harcanan güç basit bir formülle bulunur:' },
        { formula: 'P = (U<sub>giriş</sub> − U<sub>çıkış</sub>) · I<sub>yük</sub>', where: 'P: regülatörde ısıya dönen güç (W), U: gerilim (V), I: yük akımı (A). Kendi tüketimi (birkaç mA) ihmal edilmiştir.' },
        { p: `Örnek: 12 V’tan 5 V’a 0,5 A veren 7805 ≈ ${fmt(ex1.P, 1)} W ısı üretir. Bu kadar ısıyı soğutucusuz TO-220 kılıf (≈ ${ex1.Rja} °C/W) ile atmaya çalışırsa jonksiyon sıcaklığı hesapta ≈ ${fmt(ex1.TjBare, 0)} °C’ye çıkar; gerçekte regülatör ≈ 150 °C civarında termal korumaya girip çıkışı keser, soğuyunca yeniden açar. Kullanıcı bunu "kendi kendine resetliyor" diye anlatır.` },
        { p: 'Doğrusal regülatörün ikinci sınırı **düşüm gerilimidir (dropout)**: Girişin çıkıştan en az belli bir miktar yüksek olması gerekir. 7805 için tipik ≈ 2 V (yani en az ≈ 7 V giriş), AMS1117 için 1,1–1,3 V (3,3 V için en az ≈ 4,5 V giriş). Bunun altında regülatör tam iletime geçer, çıkış girişi düşüm kadar geriden izler.' },
        {
          fig: plot({
            series: [
              { fn: (x) => Math.max(0, Math.min(5, x - 2)), label: '7805 (çıkış 5 V)' },
              { fn: (x) => Math.max(0, Math.min(3.3, x - ex2.Vdo)), label: 'AMS1117-3.3' },
            ],
            x0: 0, x1: 12, y0: 0, y1: 6,
            xlabel: 'giriş gerilimi (V)', ylabel: 'çıkış (V)',
            vlines: [{ x: 7, label: '7 V' }],
            marks: [{ x: ex2.Vbat, y: ex2.VoutBat, label: `${fmt(ex2.Vbat, 1)} V pil → ${fmt(ex2.VoutBat, 1)} V` }],
            w: 460, h: 220,
          }),
          caption: 'Düşüm (dropout): giriş, çıkış + düşüm geriliminin altına inince regülatör regüle edemez; çıkış girişi geriden izler. 7805 ≈ 7 V, AMS1117-3.3 ≈ 4,5 V girişin altında düzgün çalışmaz.',
        },
        { h: 'Anahtarlamalı (buck) dönüştürücü' },
        { p: 'Buck modülleri (LM2596, MP1584, XL4015 tipi) fazla gerilimi ısıya çevirmek yerine, bir anahtarı (MOSFET ya da entegre içindeki transistör) yüksek frekansta açıp kapatarak bobin ve kondansatörle ortalama gerilimi düşürür. Verimleri %80–95’tir, ama daha fazla parçaları vardır: anahtar, serbest geçiş (Schottky) diyot ya da senkron MOSFET, bobin, giriş ve çıkış kondansatörü, geri besleme bölücüsü ve çoğunlukla bir EN (etkinleştirme) pini. Her biri ayrı arıza noktasıdır.' },
        {
          fig: svg(
            [
              small(14, 52, 'VIN', 'start'),
              line([[14, 60], [86, 60]]),
              `<circle class="sk-d" cx="50" cy="60" r="2.6"/>`,
              line([[50, 60], [50, 100]]),
              `<path class="sk-s" d="M38 100 H62 M38 112 Q50 106 62 112"/>`,
              small(66, 100, '+', 'start'),
              line([[50, 109], [50, 185]]),
              small(36, 140, 'C_in', 'end'),
              ic(100, 40, 90, 60, 'LM2596', ['VIN', 'EN'], ['FB', 'SW']),
              line([[145, 100], [145, 185]]),
              small(152, 114, 'GND', 'start'),
              line([[204, 80], [230, 80]]),
              `<circle class="sk-d" cx="230" cy="80" r="2.6"/>`,
              ind(230, 80, '', 'L 33 µH'),
              line([[290, 80], [420, 80]]),
              small(420, 72, 'VOUT', 'end'),
              line([[230, 80], [230, 124]]),
              `<path class="sk-s" d="M222 140 H238 L230 124 Z M222 124 H238"/>`,
              line([[230, 140], [230, 185]]),
              small(240, 152, 'Schottky', 'start'),
              `<circle class="sk-d" cx="330" cy="80" r="2.6"/>`,
              line([[330, 80], [330, 120]]),
              `<path class="sk-s" d="M318 120 H342 M318 128 H342"/>`,
              line([[330, 128], [330, 185]]),
              small(346, 128, 'C_out', 'start'),
              `<circle class="sk-d" cx="400" cy="80" r="2.6"/>`,
              line([[400, 80], [400, 92]]),
              `<rect class="sk-s" x="394" y="92" width="12" height="26"/>`,
              line([[400, 118], [400, 142]]),
              `<rect class="sk-s" x="394" y="142" width="12" height="26"/>`,
              line([[400, 168], [400, 185]]),
              small(412, 110, 'R2', 'start'),
              small(412, 160, 'R1', 'start'),
              `<circle class="sk-d" cx="400" cy="130" r="2.6"/>`,
              `<path class="sk-s hb-dash" d="M400 130 H440 V22 H214 V60 H204"/>`,
              small(330, 16, 'geri besleme (FB)'),
              line([[50, 185], [400, 185]]),
              gnd(290, 185),
            ].join(''),
            460,
            210,
          ),
          caption: 'Tipik buck modülü: entegrenin SW çıkışı bobin üzerinden çıkışa gider; anahtar kapalıyken akım Schottky diyottan döner. R1/R2 bölücüsü çıkışı FB pinine geri besler. Her parça ayrı bir arıza noktasıdır.',
        },
        { h: 'Bozulma mekanizmaları ve zincirleme arızalar' },
        {
          list: [
            '**Aşırı ısı**: Soğutucusuz ya da kurumuş termal macunlu regülatör sürekli termal korumaya girer; yıllar içinde iç bağlantıları yorulur, açık devre olur.',
            '**Yük kısa devresi**: Arkadaki bir seramik kondansatör (MLCC) çatlayıp kısa devre olur ya da bir entegre içeriden kısa devre yapar; regülatör akım sınırına ve termal korumaya girer. Korumalı regülatör çoğu zaman dayanır, ama ucuz klonlar yanar.',
            '**Giriş darbeleri ve ters gerilim**: Otomotiv 12 V hattındaki darbeler, adaptörün ters takılması, endüktif yüklerin (röle, motor) geri tepmesi. Girişe göre çıkışın yüksek kalması (giriş kısa devre olduğunda çıkış kondansatörü regülatörü ters besler) da içini bozabilir; bunun için çıkıştan girişe ters koruma diyotu kullanılır.',
            '**Kondansatör arızası**: Kurumuş giriş/çıkış elektrolitiği (ESR yüksek) ya da AMS1117 gibi kararlılık için belli ESR isteyen LDO’da yanlış kondansatör salınıma yol açar (bkz. **Şişmiş veya kurumuş elektrolitik kondansatör**).',
            '**Yanlış parça ve bacak bağlantısı**: 7805’in yerine 7905 ya da LM317 takmak, bacakları ters lehimlemek. Bacak sırası tiplere göre farklıdır.',
            '**Buck modülünde**: Schottky diyot kısa devre (giriş toprağa kısa devre olur), anahtar kısa devre (çıkış = giriş), bobin kopuk (çıkış 0), geri besleme direnci açık (çıkış maksimuma kaçar), EN pini yüzer ya da toprağa çekilmiş (modül kapalı).',
            '**Zincirleme**: Kısa devre olan regülatör çıkışı girişe eşitler ve 3,3 V entegreleri, mikrodenetleyiciyi, sensörleri yakar. Bu yüzden "çıkış = giriş" arızasından sonra, regülatörü değiştirmekle iş bitmez; beslenen her entegre kontrol edilir.',
          ],
        },
      ],
    },

    // ============================================================ 3
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        {
          table: {
            head: ['Alet / malzeme', 'Ne için', 'Not'],
            rows: [
              ['Multimetre (DC V, Ω, diyot kipi)', 'VIN, VOUT, GND ölçümü; hattın toprağa direnci', 'Siyah prob her zaman kartın GND’sine'],
              ['Ayarlı güç kaynağı (akım sınırlı)', 'Kartı güvenli beslemek, kısa devre aramak', 'Akım sınırı 100–300 mA ile başla'],
              ['Osiloskop', 'Salınım, dalgalanma (ripple), buck SW düğümü', '10x prob, kısa toprak yayı'],
              ['Termal kamera / izopropil alkol / parmak', 'Kısa devre yapan parçayı ısısından bulmak', 'Alkol en sıcak noktada önce buharlaşır'],
              ['Havya, sıcak hava, flux, lehim fitili', 'TO-220 ve SOT-223 sökme, çıkış bacağını kaldırma', 'SOT-223 tab’ı geniş bakıra lehimlidir: sıcak hava'],
              ['Termal macun / ped, yalıtım burcu', 'Soğutucuya montaj', 'Tab bir pine bağlıdır: yalıtım gerekebilir'],
              ['Yedek regülatör (aynı tip, aynı kılıf)', 'Değiştirme', 'Bacak sırasını veri sayfasından doğrula'],
              ['Yedek kondansatörler', 'Giriş/çıkış', 'Veri sayfasındaki değer ve tip'],
            ],
          },
        },
        { h: 'Güvenlik adımları' },
        {
          steps: [
            'Kartı adaptörden ya da bataryadan ayırarak başla. Şebeke beslemeli bir cihazdaysa (regülatör güç kartının sekonder tarafında olsa bile) kartın primer bölgesine dokunma, bulk kondansatörün boşaldığını ölç.',
            'Ölçümler için kartı mümkünse ayarlı güç kaynağından, normal giriş geriliminde ve akım sınırlı olarak besle.',
            'Prob uçlarıyla iki komşu bacağı kısa devre etme: SOT-223 ve SOT-23 bacakları sıkıdır. İnce uçlu prob ya da prob ucuna geçirilen makaron kullan. Bir anlık OUT–IN kısa devresi 3,3 V hattına 12 V verir.',
            'Çalışan regülatör ve soğutucu 80–100 °C olabilir; dokunmadan önce soğumasını bekle.',
            'Mikrodenetleyici, sensör gibi ESD hassas parçalar olan kartta topraklı bileklik kullan.',
            'Lityum pil ile beslenen kartlarda pili ayırmadan sökme işlemine başlama; pil uçlarının kısa devresi tehlikelidir.',
          ],
        },
        { box: 'warn', title: 'Regülatörü köprüleme', text: 'Çıkış yok diye regülatörün girişini doğrudan çıkışına tel ile bağlamak, 3,3 V ya da 5 V entegrelere 9–12 V vermek demektir: mikrodenetleyici, ekran, sensörler anında yanar. Regülatör yalnız doğru yedeğiyle değiştirilir.' },
      ],
    },

    // ============================================================ 4
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: 'Regülatörün üç temel ucu vardır: **giriş (IN/VIN)**, **çıkış (OUT/VOUT)**, **toprak (GND)** (ayarlı tipte ADJ). Teşhisin özü bu üç noktayı doğru sırada ölçmektir. Multimetreyi DC V kipine al, **siyah probu kartın GND’sine** (giriş konnektörünün eksi ucu, büyük bir toprak pedi ya da regülatörün GND bacağı) sabitle; kırmızıyla sırayla IN ve OUT’a dokun.' },
        {
          fig: svg(
            [
              small(20, 64, '12 V', 'start'),
              line([[50, 70], [130, 70]]),
              `<circle class="sk-d" cx="90" cy="70" r="2.6"/>`,
              line([[90, 70], [90, 98]]),
              `<path class="sk-s" d="M78 98 H102 M78 106 H102"/>`,
              line([[90, 106], [90, 160]]),
              small(74, 104, 'C_in', 'end'),
              ic(144, 50, 100, 60, '7805', ['IN'], ['OUT']),
              small(194, 104, 'GND'),
              line([[194, 110], [194, 160]]),
              line([[258, 80], [340, 80]]),
              `<circle class="sk-d" cx="300" cy="80" r="2.6"/>`,
              line([[300, 80], [300, 108]]),
              `<path class="sk-s" d="M288 108 H312 M288 116 H312"/>`,
              line([[300, 116], [300, 160]]),
              small(318, 114, 'C_out', 'start'),
              line([[340, 80], [400, 80], [400, 96]]),
              `<rect class="sk-s" x="380" y="96" width="40" height="40" rx="3"/>`,
              small(400, 120, 'yük'),
              line([[400, 136], [400, 160]]),
              line([[50, 160], [400, 160]]),
              gnd(240, 160),
              probe(130, 70, true, 'kırmızı: VIN'),
              probe(276, 80, true, ''),
              small(282, 40, 'kırmızı: VOUT', 'start'),
              probe(194, 140, false, ''),
              small(176, 132, 'siyah: GND', 'end'),
              text(440, 52, '12 V', 'middle'),
              text(440, 92, '5,0 V', 'middle'),
              small(440, 68, 'beklenen', 'middle'),
            ].join(''),
            480,
            190,
          ),
          caption: 'Regülatör ölçümü: siyah prob GND’de sabit, kırmızı prob önce IN’e, sonra OUT’a. Sağlam 7805’te IN ≈ 7–35 V, OUT 4,8–5,2 V.',
        },
        { h: 'Ölçüm sırası' },
        {
          steps: [
            '**VIN var mı?** Kart normal giriş gerilimiyle beslenirken IN bacağını ölç. Yoksa sorun regülatörde değil, öncesinde: adaptör, şarj soketi, sigorta, ters polarite diyotu, giriş bobini/ferriti (bkz. **Sigorta atmış** ve **Gevşek veya kırık şarj soketi**).',
            '**VIN yeterli mi?** VIN ≥ VOUT + düşüm olmalı (7805 için ≥ 7 V, AMS1117-3.3 için ≥ 4,5 V). Pil zayıfsa ya da giriş yükte çöküyorsa çıkış düşük görünür ama regülatör suçsuzdur.',
            '**GND sağlam mı?** Enerjiyi kes, Ω kipinde regülatörün GND bacağından kartın giriş GND’sine süreklilik ölç: 0–0,5 Ω olmalı. Kopuk GND bacağı (çatlak lehim) çıkışı yüksek ve kararsız yapar.',
            '**VOUT ne?** Tekrar enerji ver, OUT’u ölç. 4,8–5,2 V (7805) ya da 3,23–3,37 V (AMS1117-3.3) ise regülatör sağlam; arıza başka yerde.',
            '**VOUT = 0 ya da çok düşük**: Regülatöre dokun (enerjiyi kestikten hemen sonra) ya da termal kamerayla bak. **Sıcaksa** yük kısa devre / aşırı akım; **soğuksa** regülatör açık devre ya da (buck’ta) EN pini kapalı.',
            '**VOUT ≈ VIN**: Regülatör kısa devre (geçiş elemanı delinmiş) ya da ayarlı tipte geri besleme yolu açık. Hemen enerjiyi kes; beslenen entegreler risk altındadır.',
            '**Hattın toprağa direnci** (enerjisiz, Ω kipi): Kırmızı OUT’a, siyah GND’ye. Tipik 3,3 V / 5 V hatta yüzlerce Ω – birkaç kΩ okunur (kondansatörler dolarken değer yükselerek oturur). 0–5 Ω okuyorsan hatta kısa devre var.',
          ],
        },
        {
          table: {
            head: ['VIN', 'VOUT', 'Regülatör sıcaklığı', 'Olası tanı'],
            rows: [
              ['0 V', '0 V', 'Soğuk', 'Giriş tarafı arızası (adaptör, soket, sigorta, ters polarite diyotu)'],
              ['Normal (ör. 12 V)', '0 V', 'Soğuk', 'Regülatör açık devre; buck’ta EN kapalı, bobin kopuk'],
              ['Normal', '0–1 V', 'Çok sıcak', 'Yük kısa devre: regülatör akım sınırında / termal korumada'],
              ['Normal', 'Düşük (ör. 3,8 V yerine 5 V)', 'Sıcak', 'Aşırı yük ya da termal koruma; soğutucuyu ve yük akımını kontrol et'],
              ['Düşük (ör. 6 V)', 'Düşük (≈ VIN − 2 V)', 'Ilık', 'Düşüm: giriş yetersiz, regülatör suçsuz'],
              ['Normal', '≈ VIN', 'Ilık', 'Regülatör kısa devre ya da geri besleme açık: beslenen entegreleri kontrol et'],
              ['Normal', 'Salınıyor (multimetre kararsız)', 'Normal', 'Çıkış kondansatörü kurumuş/eksik/yanlış ESR; GND bacağı çatlak'],
            ],
          },
        },
        { h: 'Yük mü regülatör mü? Çıkış bacağını kaldır' },
        { p: 'Çıkış düşük ve regülatör sıcaksa iki olasılık vardır: regülatör bozuk ya da yük kısa devre. Bunu ayırmanın en temiz yolu regülatörü yükten ayırmaktır. Enerjiyi kes, regülatörün **OUT bacağını** havya ile ısıtıp kartın pedinden kaldır (TO-220’de bacağı hafifçe dışarı bük; SOT-223’te OUT tab’a bağlı olduğundan daha kolayı çıkıştaki seri ferrit boncuğunu, 0 Ω direnci ya da sigortayı sökmektir). Çıkışa yük olarak yalnız uygun bir kondansatör ve 1 kΩ direnç bağla, enerji ver:' },
        {
          list: [
            '**OUT şimdi 5,0 V / 3,3 V**: Regülatör sağlam; kısa devre yük tarafında. Ayarlı güç kaynağını hattın kendisine (ör. 3,3 V, akım sınırı 0,5–1 A) bağla ve ısınan parçayı termal kamera ya da alkolle bul: çoğunlukla çatlamış bir MLCC ya da bozuk entegre (bkz. **Entegre (IC) arızası, ESD ve ısınan çip**).',
            '**OUT yine 0 ya da yanlış**: Regülatör bozuk; değiştir. Ama yükü de ölç: kısa devre bir yük regülatörü yakmış olabilir.',
          ],
        },
        {
          fig: svg(
            [
              box(150, 8, 200, 28), text(250, 27, 'VOUT yanlış / yok'),
              tick(250, 36, 250, 52),
              box(150, 52, 200, 28), text(250, 71, 'VIN ≥ VOUT + düşüm?'),
              tick(180, 80, 80, 100), small(118, 92, 'hayır', 'end'),
              tick(320, 80, 400, 100), small(372, 92, 'evet', 'start'),
              box(10, 100, 160, 40), small(90, 116, 'giriş tarafını onar'), small(90, 130, '(adaptör, soket, sigorta)'),
              box(320, 100, 170, 40), small(405, 116, 'VOUT ≈ VIN?'), small(405, 130, 'evet → regülatör kısa devre'),
              tick(405, 140, 405, 158), small(412, 152, 'hayır', 'start'),
              box(250, 158, 240, 40), small(370, 174, 'OUT bacağını kaldır,'), small(370, 188, '1 kΩ yükle yeniden ölç'),
              tick(300, 198, 230, 218), tick(440, 198, 440, 218),
              box(80, 218, 210, 40), small(185, 234, 'OUT doğru → kısa devre'), small(185, 248, 'yükte: ısınan parçayı bul'),
              box(330, 218, 160, 40), small(410, 234, 'OUT yanlış →'), small(410, 248, 'regülatörü değiştir'),
            ].join(''),
            500,
            265,
          ),
          caption: 'Regülatör karar ağacı: önce girişi, sonra çıkışın girişe eşit olup olmadığını, en son yükten ayırarak regülatörü tek başına dene.',
        },
        { h: 'Bacak sırası: en sık yapılan hata' },
        { p: 'Aynı TO-220 kılıfına bakan regülatörlerin bacak sırası farklıdır. Yazılı yüze bakarken, bacaklar aşağıda, soldan sağa 1-2-3 sayılır. Ters takılmış ya da yanlış tiple değiştirilmiş regülatör, hem kendini hem yükü yakar.' },
        {
          table: {
            head: ['Tip', 'Kılıf', 'Pin 1', 'Pin 2', 'Pin 3', 'Tab (soğutucu yüzeyi)'],
            rows: [
              ['7805 / 7812 (pozitif sabit)', 'TO-220', 'IN', 'GND', 'OUT', 'GND'],
              ['7905 / 7912 (negatif sabit)', 'TO-220', 'GND', 'IN', 'OUT', 'IN (−)'],
              ['LM317 (pozitif ayarlı)', 'TO-220', 'ADJ', 'OUT', 'IN', 'OUT'],
              ['AMS1117-3.3 / -ADJ', 'SOT-223', 'GND / ADJ', 'OUT', 'IN', 'OUT'],
              ['78L05', 'TO-92 (düz yüz önde)', 'OUT', 'GND', 'IN', '–'],
              ['LM1117 benzerleri', 'SOT-223', 'GND / ADJ', 'OUT', 'IN', 'OUT'],
            ],
          },
        },
        {
          fig: svg(
            [
              ...[
                [20, '7805', ['IN', 'GND', 'OUT'], 'tab: GND'],
                [140, '7905', ['GND', 'IN', 'OUT'], 'tab: IN'],
                [260, 'LM317', ['ADJ', 'OUT', 'IN'], 'tab: OUT'],
                [380, 'AMS1117', ['GND', 'OUT', 'IN'], 'tab: OUT (SOT-223)', true],
              ].map(
                ([x, n, p, t, smd]) =>
                  (smd
                    ? `<rect class="hb-fill" x="${x + 25}" y="40" width="50" height="10" rx="1"/><rect class="sk-s" x="${x + 25}" y="40" width="50" height="10" rx="1"/>`
                    : `<rect class="hb-fill" x="${x + 10}" y="20" width="80" height="26" rx="3"/><rect class="sk-s" x="${x + 10}" y="20" width="80" height="26" rx="3"/><circle class="sk-s" cx="${x + 50}" cy="33" r="6"/>`) +
                  `<rect class="sk-s" x="${x + 10}" y="${smd ? 50 : 46}" width="80" height="${smd ? 44 : 48}" rx="2"/>` +
                  text(x + 50, 74, n) +
                  [0, 1, 2].map((i) => `<path class="sk-s" d="M${x + 25 + i * 25} 94 V${smd ? 112 : 130}"/>` + small(x + 25 + i * 25, 146, String(i + 1)) + small(x + 25 + i * 25, 162, p[i])).join('') +
                  small(x + 50, 182, t),
              ),
            ].join(''),
            500,
            195,
          ),
          caption: 'Yazılı yüz önde, bacaklar aşağıda: dört yaygın regülatörün bacak sırası (ilk üçü TO-220, AMS1117 SMD SOT-223: geniş tab üstte, kısa bacaklar altta). Kılıf aynı görünse de görevler farklıdır; soğutucu yüzeyi (tab) de farklı bir pine bağlıdır.',
        },
        { box: 'mistake', title: 'Tab’ı toprak sanmak', text: '7805’in tab’ı GND’dir ve soğutucuya doğrudan vidalanabilir. LM317’nin tab’ı OUT, 7905’in tab’ı IN’dir: bunlar topraklı bir soğutucuya ya da metal kasaya yalıtım pedi ve burcu olmadan vidalanırsa çıkış ya da giriş kısa devre olur.' },
      ],
    },

    // ============================================================ 5
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: 'Önce kök neden' },
        { p: 'Regülatörü neyin bozduğunu bulmadan yenisini takma. Yük tarafının toprağa direncini ölç (birkaç Ω ise kısa devre var), giriş ve çıkış kondansatörlerine bak, soğutucu ve termal macunun durumunu değerlendir, girişe gelen gerilimin regülatörün sınırını (7805 için en çok 35 V, AMS1117 için 15 V) aşmadığını doğrula. Regülatör "çıkış = giriş" arızasıyla bozulduysa beslediği her entegreyi tek tek kontrol et: besleme pininin toprağa direnci, ısınma.' },
        { h: 'Sökme' },
        {
          steps: [
            '**TO-220 (delikli)**: Soğutucu vidasını çöz. Üç bacağı lehim pompası ve flux ile tek tek temizle; bacaklar serbest kalınca regülatörü düz çek. Bacak deliğe yapışık kalmışsa bacağı ısıtırken hafifçe kıpırdat.',
            '**Yanmış TO-220**: Bacakları gövdeye yakın kes, sonra her bacağı ayrı ayrı çıkar. Pedleri lehim fitiliyle temizle.',
            '**SOT-223 (AMS1117)**: Tab, geniş bir bakır alana lehimlidir ve ısıyı çeker. Sıcak havayı 350–380 °C, orta hava akışına ayarla, bol flux sür, parçanın üstünde dairesel hareket ettir; lehim eriyince cımbızla kaldır. Kartı önden 100–150 °C’ye ısıtmak (ön ısıtıcı) işi kolaylaştırır.',
            '**Buck modülü**: Modül kart üstüne pin başlıklarıyla takılıysa başlıkların lehimini tek tek temizle. Modülün kendisi bozuksa çoğu zaman bütün modülü değiştirmek, tek tek parça aramaktan daha ekonomiktir.',
            'Pedleri fitil ve flux ile düzle, alkolle temizle.',
          ],
        },
        { h: 'Doğru yedek parça seçimi' },
        {
          list: [
            '**Aynı çıkış gerilimi ve tip**: 7805 yerine 7805; AMS1117-3.3 yerine AMS1117-3.3 (ADJ sürümünü takarsan çıkış 1,25 V olur). Pozitif yerine negatif regülatör takılmaz.',
            '**Akım**: Orijinal akım sınıfı ya da üstü (78L05 = 100 mA, 7805 = 1–1,5 A, AMS1117 = 0,8–1 A).',
            '**Kılıf ve bacak sırası**: Aynı kılıf ve aynı bacak sırası. Farklı bir eşdeğer kullanacaksan veri sayfasından bacak sırasını doğrula.',
            '**Düşüm gerilimi**: Pil beslemeli cihazda düşük düşümlü (LDO) bir tip gerekiyor olabilir. 3,7 V Li-ion’dan 3,3 V için AMS1117 değil, 0,1–0,3 V düşümlü bir LDO uygundur.',
            '**Kararlılık ve kondansatörler**: Bazı LDO’lar belli ESR aralığında kararlıdır (AMS1117 çıkışında tipik 22 µF tantal ya da elektrolitik; bazı modern LDO’lar yalnız seramikle kararlıdır). Yeni regülatörün veri sayfasındaki kondansatör önerisine uy.',
            '**Giriş/çıkış kondansatörleri**: 7805 için girişte 0,33 µF, çıkışta 0,1 µF seramik minimumdur; pratikte girişte 10–100 µF elektrolitik + 100 nF seramik, çıkışta 10–47 µF + 100 nF iyi çalışır. Kondansatörleri regülatör bacaklarına yakın yerleştir.',
            '**Ayarlı tipte bölücü**: LM317’de çıkış 1,25 · (1 + R2/R1). ' + `R1 = ${adj.R1} Ω, R2 = ${adj.R2} Ω ile ${fmt(adj.Vout, 2)} V elde edilir; R2 ${adj.R2drift} Ω’a kayarsa çıkış ${fmt(adj.VoutDrift, 2)} V olur. Bölücü dirençlerini de ölç (bkz. **Yanmış veya değeri kaçmış direnç**).`,
          ],
        },
        { h: 'Takma, soğutucu ve lehim' },
        {
          steps: [
            'Bacak sırasını kartın serigrafisi ve şemayla karşılaştır; takmadan önce bir kez daha veri sayfasına bak.',
            'TO-220’yi soğutucuya monte ediyorsan yüzeyi temizle, ince ve eşit bir kat termal macun sür (fazlası ısı iletimini kötüleştirir) ya da silikon termal ped koy. Tab GND değilse yalıtım pedi ve vida burcu kullan; montajdan sonra tab ile soğutucu arasında Ω kipinde OL ölç.',
            'Önce vidayı sık, sonra bacakları lehimle: tersini yaparsan vida sıkılırken bacaklar ve lehim zorlanır.',
            'Lehimler parlak ve konik olmalı; GND bacağına özellikle dikkat et (çatlak GND bacağı kararsız ve yüksek çıkış yapar).',
            'SOT-223’te önce tek bir pede az lehim koy, parçayı hizala, o pedi lehimle; sonra diğer bacakları ve en son tab’ı bol lehim ve flux ile, tab ile bakır alan arasında boşluk kalmayacak şekilde lehimle (tab soğutucudur).',
            'Flux artıklarını alkolle temizle.',
          ],
        },
        {
          calc: {
            title: 'Doğrusal regülatör ısı hesabı',
            inputs: [
              { k: 'vin', label: 'Giriş gerilimi', v: 12, unit: 'V' },
              { k: 'vout', label: 'Çıkış gerilimi', v: 5, unit: 'V' },
              { k: 'i', label: 'Yük akımı', v: 300, unit: 'mA' },
              { k: 'ta', label: 'Ortam (kutu içi) sıcaklığı', v: 40, unit: '°C' },
              { k: 'tip', label: 'Regülatör ve montaj', v: 'to220', options: Object.entries(TYPES).map(([k, t]) => [k, t.name]) },
            ],
            out: (v) => {
              const vin = Number(v.vin);
              const vout = Number(v.vout);
              const i = Number(v.i) / 1000;
              const ta = Number(v.ta);
              const t = TYPES[v.tip] || TYPES.to220;
              if (!(vin > 0) || !(vout > 0) || !(i >= 0) || !Number.isFinite(ta)) return 'Gerilimler 0’dan büyük, akım 0 ya da pozitif olmalı.';
              if (vin <= vout) return 'Giriş çıkıştan büyük olmalı: doğrusal regülatör gerilimi yalnız düşürebilir.';
              const head = vin - vout;
              const dropMsg = head < t.vdo ? ` Dikkat: giriş-çıkış farkı ${fmt(head, 2)} V, düşüm (≈ ${fmt(t.vdo, 1)} V) altında; çıkış ≈ ${fmt(Math.max(0, vin - t.vdo), 2)} V’a düşer.` : '';
              const p = head * i;
              const tj = ta + p * t.rth;
              const verdict = tj >= 125 ? 'Çok sıcak: termal korumaya girer ya da ömrü kısalır. Daha büyük soğutucu, daha düşük giriş gerilimi ya da buck dönüştürücü kullan.' : tj >= 100 ? 'Sınırda: soğutucuyu büyüt ya da girişi düşür.' : 'Uygun.';
              return `Harcanan güç P ≈ ${fmt(p, 2)} W. Toplam ısıl direnç ≈ ${fmt(t.rth, 1)} °C/W → jonksiyon ${tj > 150 ? `hesapta ≈ ${fmt(tj, 0)} °C (gerçekte ≈ 150 °C’de termal koruma çıkışı keser)` : `≈ ${fmt(tj, 0)} °C`}. ${verdict}${dropMsg}`;
            },
          },
        },
        {
          example: {
            title: '7805 için soğutucu seçimi',
            q: `Bir kart 12 V adaptörden 7805 ile 0,5 A çekiyor; eski 7805 soğutucusuz takılmış ve bozulmuş. Kutu içi ${ex1.Ta} °C. Jonksiyonu ${ex1.Tj} °C’de tutmak için nasıl bir soğutucu gerekir?`,
            given: [`U_giriş = ${ex1.Vin} V, U_çıkış = ${ex1.Vout} V, I = ${ex1.I} A`, `R_θJC ≈ ${ex1.Rjc} °C/W (TO-220), R_θCS ≈ ${fmt(ex1.Rcs, 1)} °C/W (macun/ped)`, `Soğutucusuz R_θJA ≈ ${ex1.Rja} °C/W`],
            steps: [
              `P = (${ex1.Vin} − ${ex1.Vout}) × ${ex1.I} = ${fmt(ex1.P, 1)} W.`,
              `Soğutucusuz: T_j ≈ ${ex1.Ta} + ${fmt(ex1.P, 1)} × ${ex1.Rja} ≈ ${fmt(ex1.TjBare, 0)} °C → imkânsız; regülatör sürekli termal korumaya giriyordu, sonunda bozuldu. Kök neden budur.`,
              `İzin verilen toplam ısıl direnç: (${ex1.Tj} − ${ex1.Ta}) / ${fmt(ex1.P, 1)} ≈ ${fmt(ex1.Rtot, 1)} °C/W.`,
              `Soğutucu için kalan: ${fmt(ex1.Rtot, 1)} − ${ex1.Rjc} − ${fmt(ex1.Rcs, 1)} ≈ ${fmt(ex1.Rsa, 1)} °C/W.`,
            ],
            result: `En çok ≈ ${fmt(ex1.Rsa, 0)} °C/W’lık (orta boy, kanatlı) bir soğutucu ve termal macun gerekir. Daha iyisi: bu akım ve gerilim farkında bir buck modülü kullanmak.`,
          },
        },
        {
          example: {
            title: 'AMS1117 neden pille çalışmıyor?',
            q: `Bir sensör kartı USB’den (${ex2.Vin} V) sorunsuz çalışıyor, ama ${fmt(ex2.Vbat, 1)} V Li-ion pile bağlanınca kendi kendine resetliyor. Kartta AMS1117-3.3 var, yük ≈ ${ex2.I * 1000} mA.`,
            given: [`AMS1117 düşüm gerilimi ≈ ${fmt(ex2.Vdo, 1)} V`, `USB: ${ex2.Vin} V, pil: ${fmt(ex2.Vbat, 1)} V (dolu 4,2 V, boş 3,0 V)`, `SOT-223 R_θJA ≈ ${ex2.Rja} °C/W`],
            steps: [
              `USB’de: fark ${fmt(ex2.Vin - ex2.Vout, 1)} V > ${fmt(ex2.Vdo, 1)} V, regülasyon var. Isı: P = ${fmt(ex2.Vin - ex2.Vout, 1)} × ${ex2.I} ≈ ${fmt(ex2.P, 2)} W, T_j ≈ ${ex2.Ta} + ${fmt(ex2.P, 2)} × ${ex2.Rja} ≈ ${fmt(ex2.Tj, 0)} °C: uygun.`,
              `Pilde: fark ${fmt(ex2.Vbat - ex2.Vout, 1)} V < ${fmt(ex2.Vdo, 1)} V. Regülatör düşümde: çıkış ≈ ${fmt(ex2.Vbat, 1)} − ${fmt(ex2.Vdo, 1)} ≈ ${fmt(ex2.VoutBat, 1)} V.`,
              'Mikrodenetleyicinin düşük gerilim koruması (brown-out) bu gerilimde resetler. Regülatör bozuk değil, bu uygulama için yanlış seçilmiş.',
            ],
            result: 'Çözüm: düşümü 0,1–0,3 V olan bir LDO kullanmak (aynı kılıf ve bacak sırasına dikkat ederek) ya da pil gerilimini bir buck-boost ile düzenlemek.',
          },
        },
      ],
    },

    // ============================================================ 6
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        {
          steps: [
            '**Enerjisiz kontrol**: OUT ile GND arası Ω (kısa devre yok, yüzlerce Ω – kΩ), IN ile GND arası, IN ile OUT arası (kısa devre olmamalı). Soğutucu ile tab arası (yalıtım gerekiyorsa OL).',
            '**Akım sınırlı ilk enerji**: Ayarlı güç kaynağını kartın normal giriş gerilimine, akım sınırını beklenen akımın biraz üstüne (ör. 150–300 mA) ayarla. Kaynak hemen akım sınırına (CC) giriyorsa kapat: kısa devre sürüyor.',
            '**VIN ve VOUT**: Siyah prob GND’de, VIN ve VOUT’u ölç. 7805: 4,8–5,2 V; AMS1117-3.3: 3,23–3,37 V. Çıkış kaldırılmış bacakla yalnız test yükünde doğruysa bacağı yeniden lehimleyip kartla birlikte tekrar ölç.',
            '**Yük altında**: Cihazı normal işlevinde çalıştır (röleler çekerken, Wi-Fi gönderirken, ekran parlakken) ve VOUT’un %5 içinde kaldığını doğrula. Ani yüklerde (röle, motor) çıkış çöküyorsa giriş kondansatörünü büyüt.',
            '**Dalgalanma ve salınım**: Osiloskopla VOUT’a bak (AC kuplaj, 20 MHz bant sınırı): doğrusal regülatörde birkaç mV, buck’ta 10–50 mV tepeden tepeye normal. Sinüs benzeri sürekli salınım (yüzlerce kHz) çıkış kondansatörünün yanlış ya da kurumuş olduğunu gösterir.',
            '**Isınma**: 15–30 dakika sonra regülatörün ve soğutucunun sıcaklığını ölç. Hesaplanan değerle karşılaştır; soğutucu elle 5 saniye tutulamayacak kadar sıcaksa (> 60 °C) yeniden değerlendir.',
            '**Buck modülünde**: Giriş akımını da ölç; verimi P_çıkış / P_giriş ile hesapla (%80–95 beklenir). Bobinin ve diyotun ısınmasına bak; ince ıslık sesi aşırı yük ya da kararsız geri besleme işaretidir.',
          ],
        },
        {
          table: {
            head: ['Ölçüm', 'Nasıl', 'Kabul'],
            rows: [
              ['VOUT (7805)', 'DC V, siyah GND', '4,8–5,2 V'],
              ['VOUT (AMS1117-3.3)', 'DC V, siyah GND', '3,23–3,37 V'],
              ['VIN − VOUT', 'İki ölçümün farkı', '≥ düşüm (7805 ≈ 2 V, AMS1117 ≈ 1,2 V)'],
              ['Dalgalanma (ripple)', 'Osiloskop, AC kuplaj', 'Lineer < 10 mV, buck < 50 mV tepeden tepeye'],
              ['Regülatör / soğutucu sıcaklığı', 'Termal kamera / termometre', 'Hesaplanan T_j < 100 °C, kasa < 70–80 °C'],
              ['Buck verimi', 'P_çıkış / P_giriş', '%80–95'],
            ],
          },
        },
        {
          example: {
            title: 'Doğrusal mı, buck mı?',
            q: `Tamir ettiğin kartta 7805, ${ex3.Vin} V’tan ${ex3.I} A çekiyor ve sürekli ısınıyor. Yerine %${Math.round(ex3.eta * 100)} verimli bir buck modülü koysan ne değişir?`,
            given: [`U_giriş = ${ex3.Vin} V, U_çıkış = ${ex3.Vout} V, I = ${ex3.I} A`, `Buck verimi η ≈ ${fmt(ex3.eta, 2)}`],
            steps: [
              `Doğrusal kayıp: (${ex3.Vin} − ${ex3.Vout}) × ${ex3.I} = ${fmt(ex3.Plin, 1)} W; verim yalnız ≈ %${fmt(ex3.etaLin, 0)}.`,
              `Buck: çıkış gücü ${fmt(ex3.Pout, 1)} W, giriş gücü ${fmt(ex3.Pout, 1)} / ${fmt(ex3.eta, 2)} ≈ ${fmt(ex3.PinBuck, 2)} W, kayıp ≈ ${fmt(ex3.Pbuck, 2)} W.`,
              `Girişten çekilen akım da düşer: ≈ ${fmt(ex3.IinBuck, 2)} A (doğrusalda ${ex3.I} A).`,
            ],
            result: `Isı ${fmt(ex3.Plin, 1)} W’tan ≈ ${fmt(ex3.Pbuck, 2)} W’a iner. Ancak buck modülünü yerleştirirken çıkış gerilimini yük bağlamadan ayarla, dalgalanmayı ölç ve gürültüye hassas devrelerde (ses, ADC) ek filtre düşün.`,
          },
        },
      ],
    },

    // ============================================================ 7
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Yükteki kısa devreyi bulmadan regülatör değiştirmek', text: 'Regülatör sıcak ve çıkış düşükse çoğunlukla suçlu yük tarafındadır. Yeni regülatör de aynı akım sınırına girer ya da (korumasız klonsa) yanar. Önce çıkış bacağını kaldırıp ayır, sonra hattaki kısa devreyi bul.' },
        { box: 'mistake', title: 'Bacak sırasını kontrol etmeden eşdeğer takmak', text: '7805 yerine eldeki LM317’yi, AMS1117 yerine başka bir SOT-223 LDO’yu "aynı kılıf" diye takmak: bacak sırası ve tab bağlantısı farklıysa çıkışa giriş gerilimi gelir. Veri sayfasına bakmadan takma.' },
        { box: 'mistake', title: 'GND yerine yanlış noktaya prob koymak', text: 'Siyah probu metal kasaya ya da başka bir hattın eksisine koyarak ölçmek yanıltıcı sonuç verir; ayrıca şebeke beslemeli cihazlarda primer tarafın "toprağı" sekonder GND değildir. Siyah probu her zaman ölçtüğün regülatörün GND bacağına ya da giriş konnektörünün eksi ucuna koy.' },
        { box: 'mistake', title: 'Çıkış kondansatörünü atlamak', text: 'LDO’lar çıkış kondansatörü olmadan ya da yanlış ESR’li kondansatörle salınım yapabilir. Multimetre bunu ortalama değer olarak "doğru" gösterir, ama mikrodenetleyici resetlenir. Kondansatörü veri sayfasına göre seç ve regülatöre yakın yerleştir.' },
        { box: 'mistake', title: 'Termal macunu fazla sürmek ya da hiç sürmemek', text: 'Kalın macun katmanı yalıtkan gibi davranır; hiç macun olmaması ise hava boşluğu bırakır. İnce ve eşit bir tabaka, vida doğru torkla sıkılmış: hedef budur (bkz. **Aşırı ısınma: toz, kurumuş termal macun, fan**).' },
        { h: 'Tamir mi, değişim mi?' },
        { p: 'Regülatörün kendisi ucuz ve kolay bulunur; regülatör değişimi neredeyse her zaman tamire değer. Ekonomik soru, "çıkış = giriş" arızasından sonra arkadaki entegrelerin durumudur: mikrodenetleyici programlıysa (özel yazılım) ve yazılım bulunamıyorsa, ya da çok sayıda BGA entegre yanmışsa kartı değiştirmek daha mantıklı olabilir. Hazır buck modüllerinde, modülün yeni fiyatı parça parça arıza aramaktan çoğu zaman ucuzdur; ama kök nedeni (aşırı yük, yanlış giriş gerilimi, kısa devre yük) yine bulmalısın.' },
        { h: 'Bakım ve önleme' },
        {
          list: [
            'Regülatöre giriş ile çıkış arasındaki gerilim farkını gereksiz yere büyük tutma: 24 V’tan 5 V’a doğrusal regülatörle inmek yerine önce buck ile 7–9 V’a in.',
            'Soğutucu ve termal macunu birkaç yılda bir kontrol et; tozu temizle.',
            'Endüktif yükleri (röle, motor) besleyen hatlarda serbest geçiş diyotu ve yeterli giriş kondansatörü kullan.',
            'Girişte ters polarite koruması (seri diyot ya da P-MOSFET) ve gerekiyorsa TVS diyot (otomotiv) bulunsun.',
            'Çıkış kondansatörü büyük olan devrelerde çıkıştan girişe ters koruma diyotu (ör. 1N4007) ekle: giriş kısa devre olursa çıkış kondansatörü regülatörün içinden boşalmaz.',
            'Buck modülünün çıkış gerilimini her zaman yük bağlamadan önce ayarla; ayar trimpotu titreşimle kayabilir, gerekirse sabitle.',
          ],
        },
      ],
    },

    // ============================================================ 8
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Regülatör teşhisi üç noktadır: siyah prob GND’de, kırmızıyla önce VIN, sonra VOUT; GND bağlantısını da Ω kipinde doğrula.',
            'VIN ≥ VOUT + düşüm olmalı: 7805 ≈ 7 V, AMS1117-3.3 ≈ 4,5 V. Altında regülatör suçsuzdur.',
            'Çıkış düşük ve regülatör sıcak → büyük olasılıkla yük kısa devre; çıkış bacağını kaldırıp regülatörü tek başına dene.',
            'Çıkış = giriş → regülatör kısa devre ya da geri besleme açık; beslenen bütün entegreleri kontrol et.',
            'Doğrusal regülatörde ısı P = (VIN − VOUT) · I; soğutucu ve termal macun bu hesapla seçilir.',
            'Aynı kılıftaki regülatörlerin bacak sırası ve tab bağlantısı farklıdır (7805, 7905, LM317, AMS1117).',
            'Giriş/çıkış kondansatörleri veri sayfasına göre seçilir; yanlış ESR salınım yapar.',
            'Tamirden sonra akım sınırlı beslemeyle başla; VOUT’u yük altında, dalgalanmayı osiloskopla, sıcaklığı termal ölçümle doğrula.',
          ],
        },
        {
          check: [
            { q: 'VIN 12 V, VOUT 0,4 V ve 7805 çok sıcak. En olası neden nedir, nasıl doğrularsın?', a: 'Yük tarafında kısa devre; regülatör akım sınırında. Enerjiyi kesip OUT bacağını kaldırırsın, 1 kΩ test yüküyle VOUT 5 V çıkıyorsa regülatör sağlam, kısa devre yükte.' },
            { q: 'AMS1117-3.3 girişinde 3,9 V var, çıkış 2,7 V. Regülatör bozuk mu?', a: 'Hayır, düşümdedir: 3,9 − 1,2 ≈ 2,7 V. AMS1117 düzgün çalışmak için ≈ 4,5 V ister; giriş yetersiz ya da uygulama için düşük düşümlü bir LDO gerekir.' },
            { q: '3,3 V hattında 5 V ölçtün. Regülatörü değiştirmek yeterli mi?', a: 'Hayır. Regülatör kısa devre olmuş ya da geri besleme açılmış; 3,3 V entegreler 5 V görmüştür. Beslenen her entegrenin besleme pininin toprağa direncini ve ısınmasını kontrol etmelisin.' },
            { q: '12 V’tan 5 V’a 0,5 A veren 7805’te kaç W ısı oluşur, soğutucusuz ne olur?', a: `P = 7 × 0,5 = ${fmt(ex1.P, 1)} W. Soğutucusuz (≈ 50 °C/W) jonksiyon hesapta ≈ ${fmt(ex1.TjBare, 0)} °C’ye çıkar; regülatör termal korumaya girip kapanır, uzun vadede bozulur.` },
            { q: 'LM317’yi topraklı metal kasaya doğrudan vidalarsan ne olur?', a: 'LM317’nin tab’ı OUT’tur; çıkış kasaya, yani toprağa kısa devre olur. Yalıtım pedi ve burç gerekir.' },
            { q: 'Buck modülünün çıkışı girişle aynı. Hangi parçalar şüphelidir?', a: 'Kısa devre anahtar (entegre içindeki transistör ya da MOSFET) ve açık geri besleme direnci (FB bölücüsünün üst ya da alt direnci, ya da FB yolunun kopukluğu).' },
            { q: 'Regülatör çıkışı multimetrede 5,0 V görünüyor ama mikrodenetleyici rastgele resetleniyor. Ne kontrol edersin?', a: 'Osiloskopla çıkışta salınım ve çökmeleri: çıkış kondansatörü (kurumuş, eksik, yanlış ESR), GND bacağındaki çatlak lehim ve yük anında giriş geriliminin düşüme girip girmediği.' },
          ],
        },
      ],
    },
  ],
};
