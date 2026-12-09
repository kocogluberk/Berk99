// Tamir Atölyesi — Trafo ve bobin sargısı arızası
import { svg, line, text, small, box, tick, meter } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
// Bakırda direnç yöntemiyle sıcaklık: ΔT = (R_sıcak / R_soğuk − 1) · (234,5 + T_soğuk)
const K_CU = 234.5;
const tempRise = (rc, rh, tc) => (rh / rc - 1) * (K_CU + tc);
const ex1 = { Rc: 2.0, Rh: 2.36, Tc: 20 };
ex1.dT = tempRise(ex1.Rc, ex1.Rh, ex1.Tc);
ex1.Th = ex1.Tc + ex1.dT;

// Örnek 2: dönüştürme oranı ve boşta gerilim
const ex2 = { Vp: 230, Vs0: 13.8, Vsn: 12 };
ex2.ratio = ex2.Vp / ex2.Vs0;
ex2.reg = ((ex2.Vs0 - ex2.Vsn) / ex2.Vsn) * 100;
ex2.Vdc = ex2.Vs0 * Math.SQRT2 - 1.4;

// Seri lamba: 60 W akkor ampulün sıcak direnci
const lamp = { P: 60, V: 230 };
lamp.R = lamp.V ** 2 / lamp.P;
lamp.Imax = lamp.V / lamp.R;

// Halka (ringing) testi: sönümlü salınım, Q’ya göre
const ring = { Qok: 25, Qbad: 2 };
const cycles25 = (Q) => (Q * Math.log(4)) / Math.PI; // genlik %25'e inene kadar periyot sayısı
ring.nOk = cycles25(ring.Qok);
ring.nBad = cycles25(ring.Qbad);

// Örnek 3: SMPS trafosunda LCR ölçümü
const ex3 = { Lnom: 600, Lmeas: 85, Qnom: 30, Qmeas: 1.5 };
ex3.drop = (1 - ex3.Lmeas / ex3.Lnom) * 100;

// Mıknatıslanma akımı ile 50 Hz endüktans tahmini (20 VA trafo, boşta 25 mA)
const mag = { V: 230, I: 0.025, f: 50 };
mag.X = mag.V / mag.I;
mag.L = mag.X / (2 * Math.PI * mag.f);

const CLASSES = { A: 105, E: 120, B: 130, F: 155, H: 180 };

export default {
  sections: [
    // ============================================================ 1
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Trafo ve bobin, içinde yalnız bakır tel ve manyetik çekirdek bulunan, "bozulmaz" sanılan parçalardır. Oysa tezgâha her hafta bir trafo ya da bobin arızası gelir. Şikâyet genellikle şu cümlelerden biridir: "Cihaz tamamen ölü, ama sigorta sağlam", "trafo çok ısınıyor, elle tutulmuyor", "eskiden sessizdi, şimdi yüksek sesle vızıldıyor", "çıkış gerilimi düşük, yük bağlayınca iyice düşüyor", "adaptörden ince bir ıslık sesi geliyor", "yanık vernik kokusu var".' },
        { p: 'Bu arızaların hepsi üç ana türe ayrılır:' },
        {
          list: [
            '**Kopuk (açık) sargı**: Sargının bir yerinde tel kopmuştur ya da içine gömülü **termik sigorta** açılmıştır. Belirti: çıkış hiç yok, trafo soğuk ve sessiz. Küçük şebeke trafolarında en yaygın arıza budur.',
            '**Kısa devre spir (sarım arası kısa devre)**: Komşu sarımların vernik yalıtımı delinmiş, birkaç sarım birbirine değmiştir. Belirti: trafo boştayken bile ısınır, vızıldar, çıkış gerilimi düşer, sigortayı attırabilir, yanık vernik kokusu gelir.',
            '**Yalıtım arızası (sargı-çekirdek ya da primer-sekonder)**: Sargı çekirdeğe ya da iki sargı birbirine kaçak yapar. Belirti: kaçak akım rölesi atar, cihaz gövdesi çarpar, sekonder tarafta şebeke gerilimi görünür. **En tehlikeli** türdür.',
          ],
        },
        { p: 'Bobinlerde (endüktör, şok bobini) benzer tablo görülür: anahtarlamalı güç kaynağında çıkış bobini kopar (çıkış yok), kırık ferrit çekirdekli bobin endüktansını kaybeder (MOSFET aşırı akımdan yanar, çıkış kararsız), ortak mod (common mode) giriş filtresi bobininin teli kopar (cihaz ölü), PFC bobini ısınıp verniği kararır.' },
        { h: 'Gözle, burunla, kulakla' },
        {
          list: [
            '**Bak**: Sargının dış bandı kararmış ya da kabarmış mı? Vernik eriyip akmış mı? Terminal ucunda kopuk ince tel var mı? Ferrit çekirdekte çatlak ya da kopmuş parça var mı? Bobin bacaklarında halka şeklinde çatlak lehim var mı (ağır parçalar titreşimle lehimi çatlatır; bkz. **Soğuk ve çatlak lehim**)?',
            '**Kokla**: Kısa devre spirde sargının içi ısındığı için tipik, keskin "yanık vernik" kokusu çıkar.',
            '**Dinle**: 50 Hz şebeke trafosunda hafif uğultu normaldir; yüksek sesli, titreşimli, tıkırdayan vızıltı anormaldir. Anahtarlamalı kaynaklarda duyulabilir ıslık (bobin ötmesi, coil whine) çoğu zaman yük ya da geri besleme sorununun işaretidir.',
            '**Dokun (yalnız enerji kesildikten sonra)**: Boşta çalışan sağlam bir şebeke trafosu ılıktır; birkaç dakikada elle tutulmayacak kadar ısınıyorsa kısa devre spir ya da yükte kısa devre vardır.',
          ],
        },
        { p: 'Yukarıdaki **3B tezgâhta** trafonun sargılarının nasıl ölçüldüğünü adım adım izle. **🔬 Simülatörde dene** düğmesiyle de "Trafo + doğrultucu" devresinde kopuk sargıyı osiloskop ve multimetreyle ölçerek bulabilirsin.' },
      ],
    },

    // ============================================================ 2
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: 'Trafo, ortak bir manyetik çekirdeğe sarılmış iki (ya da daha çok) sargıdan oluşur. Primere uygulanan alternatif gerilim çekirdekte değişen bir manyetik akı oluşturur; bu akı sekonderde, sarım sayılarıyla orantılı bir gerilim indükler. Bobin ise tek sargılı bir enerji deposudur: akımı manyetik alanda saklar, akımın ani değişimine karşı koyar.' },
        { formula: 'U<sub>p</sub> / U<sub>s</sub> ≈ N<sub>p</sub> / N<sub>s</sub>', where: 'U: gerilim (V), N: sarım sayısı; p: primer, s: sekonder. Boşta ölçülen oran sarım oranına çok yakındır.' },
        { p: 'Sağlam bir trafo boştayken primerden yalnızca küçük bir **mıknatıslanma akımı** çeker: çekirdeği mıknatıslamak için gereken, çoğunlukla 20 VA’lık bir trafoda 10–40 mA. Bu akım küçüktür çünkü primerin endüktif reaktansı yüksektir. Örneğin 230 V’ta 25 mA çeken bir primerin 50 Hz’deki reaktansı ≈ ' + fmt(mag.X / 1000, 1) + ' kΩ, endüktansı ≈ ' + fmt(mag.L, 0) + ' H’dir. Oysa aynı primerin **DC direnci** yalnızca birkaç yüz ohmdur; akımı sınırlayan direnç değil, endüktanstır. Bu, kısa devre spirin neden bu kadar yıkıcı olduğunu açıklar.' },
        { h: 'Kısa devre spir neden trafoyu yakar?' },
        { p: 'Birkaç sarım birbirine değdiğinde, o sarımlar çekirdeğin etrafında kapalı bir halka oluşturur. Bu halka, **kısa devre edilmiş tek sarımlık bir sekonder** gibi davranır. Çekirdekteki akı bu halkada indüklenen gerilimi neredeyse sıfır dirençli bir döngüde dolaştırır; halkadan çok büyük bir akım geçer. Primer bunu bir yük gibi görür ve boştayken bile büyük akım çeker. Halka ısınır, komşu sarımların verniğini de eritir, kısa devre büyür. Bu yüzden kısa devre spir kendi kendine iyileşmez, zamanla kötüleşir.' },
        {
          fig: svg(
            [
              `<path class="hb-fill" fill-rule="evenodd" d="M110 30 H390 V190 H110 Z M170 70 H330 V150 H170 Z"/>`,
              `<rect class="sk-s" x="110" y="30" width="280" height="160" rx="4"/>`,
              `<rect class="sk-s" x="170" y="70" width="160" height="80" rx="2"/>`,
              `<path class="sk-s hb-dash" d="M140 50 H360 V170 H140 Z"/>`,
              tick(250, 170, 230, 170),
              small(250, 114, 'çekirdek penceresi'),
              small(250, 24, 'saç (laminasyon) çekirdek'),
              small(320, 164, 'akı yolu', 'end'),
              ...[0, 1, 2, 3, 4, 5].map((i) => `<path class="sk-s" d="M100 ${58 + i * 18} L180 ${50 + i * 18}"/>`),
              text(70, 70, 'primer', 'end'),
              small(70, 86, 'N_p sarım', 'end'),
              ...[0, 1, 2, 3, 4].map((i) => `<path class="sk-s" d="M320 ${64 + i * 18} L400 ${56 + i * 18}"/>`),
              `<rect class="hb-danger" x="314" y="128" width="92" height="16" rx="3"/>`,
              text(420, 70, 'sekonder', 'start'),
              small(420, 140, 'kısa devre', 'start'),
              small(420, 154, 'spir (halka)', 'start'),
              small(250, 210, 'akı her iki sargıdan ve kısa devre halkasından geçer'),
              small(250, 224, 'halkada büyük akım dolaşır → ısı, vızıltı, düşük çıkış'),
            ].join(''),
            500,
            235,
          ),
          caption: 'Kısa devre spir: yalıtımı delinen birkaç sarım çekirdek etrafında kapalı bir halka oluşturur. Halka, kısa devre edilmiş tek sarımlık bir sekonder gibi davranır.',
        },
        { h: 'Bozulma mekanizmaları' },
        {
          list: [
            '**Aşırı yük ve sekonderde kısa devre**: Doğrultucu köprü diyot ya da filtre kondansatörü kısa devre olursa sekonder aşırı akım çeker; sargı ısınır, vernik bozulur, termik sigorta açılır. Trafonun kök nedeni çoğu zaman sekonderin arkasındadır.',
            '**Yarım dalga doğrultma ve DC bileşen**: Köprünün bir diyotu açılırsa devre yarım dalgaya düşer; sekonderden tek yönlü akım geçer, çekirdek doyuma yaklaşır. Sonuç: vızıltı, ısınma, düşük çıkış.',
            '**Aşırı gerilim ve yanlış frekans**: 115 V primerli trafonun 230 V’a bağlanması (seçici anahtar yanlış konumda) çekirdeği doyurur, akım birkaç kat artar. 60 Hz için tasarlanmış küçük trafo 50 Hz’de daha sıcak çalışır.',
            '**Isıl yaşlanma**: Sargı yalıtım sınıfının (ör. sınıf B = 130 °C) üstünde uzun süre çalışma verniği kırılgan yapar; titreşimle çatlar, kısa devre spir başlar.',
            '**Nem ve korozyon**: İnce primer teli (0,05–0,1 mm) terminal noktasında korozyonla kopar. Nemli ortamdaki trafolarda yaygındır.',
            '**Mekanik darbe ve titreşim**: Ferrit çekirdek kırılır (cihaz düşmüş), ağır bobin bacağının lehimi çatlar, saç paketi gevşer ve vızıldar.',
            '**Gerilim darbeleri**: Şebekedeki yıldırım darbeleri primerin ilk sarımları arasında delinme yapabilir.',
            '**Anahtarlamalı kaynakta doyum**: Geri besleme ya da kontrol arızası yüzünden MOSFET çok uzun iletimde kalırsa ferrit trafo/bobin doyuma girer, akım sınırsız yükselir; MOSFET ve akım algılama direnci yanar.',
          ],
        },
        { h: 'Zincirleme arızalar' },
        { p: 'Trafo arızası zincirin hem başında hem sonunda olabilir. **Trafoyu bozan**: kısa devre köprü diyot, kısa devre filtre kondansatörü, aşırı yük, yanlış giriş gerilimi. **Trafonun bozduğu**: kısa devre spir primer sigortasını attırır; yalıtımı delinen trafo sekonder tarafa şebeke gerilimi taşır ve düşük gerilimli entegreleri yakar; kopmuş anahtarlamalı kaynak trafosunun yardımcı sargısı PWM entegresini beslemez; kırık çekirdekli bobin MOSFET’i yakar. Trafo değiştirdiğinde mutlaka köprüyü, filtre kondansatörünü ve yükü de ölç.' },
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
              ['Multimetre (Ω, süreklilik, AC V, AC A)', 'Sargı direnci, kopukluk, boşta gerilim, mıknatıslanma akımı', 'Düşük Ω’da prob sıfırını düş'],
              ['LCR metre', 'Endüktans (L) ve kalite faktörü (Q) ölçümü', '1 kHz ya da 10 kHz test frekansı'],
              ['Halka (ring) test cihazı ya da osiloskop + darbe üreteci', 'Kısa devre spir testi', 'Ferrit trafolarda çok etkili'],
              ['İzolasyon (megger) ölçer, 500 V DC', 'Sargı-sargı ve sargı-çekirdek yalıtımı', 'Sağlam: > 100 MΩ'],
              ['Seri lamba (40–100 W akkor ampul)', 'İlk enerji, kısa devre spir testi', 'LED ya da tasarruflu ampul olmaz'],
              ['Ayırma (izolasyon) trafosu ve varyak', 'Güvenli ve kademeli şebeke uygulaması', 'Ayırma trafosu toprakla teması kaldırır, şok riskini sıfırlamaz'],
              ['Havya (geniş uç), lehim pompası, flux', 'Kalın bacaklı trafo/bobin sökme', 'Çok bacaklı trafoda pompa + fitil'],
              ['Termometre / termal kamera', 'Isınma kontrolü', 'Direnç yöntemiyle iç sıcaklık da hesaplanır'],
              ['Yedek termik sigorta, vernik, kaptan bant', 'Termik sigorta ve sargı onarımı', 'Aynı açılma sıcaklığı ve akım'],
            ],
          },
        },
        { h: 'Güvenlik adımları' },
        {
          steps: [
            'Ölçümlerin büyük kısmı (direnç, süreklilik, LCR, halka testi) **enerjisiz** yapılır. Fişi çek, karttaki kondansatörleri boşalt.',
            'Primer şebekeye bağlıdır: 230 V AC, doğrultulmuş bulk hattında ≈ 325 V DC. Anahtarlamalı kaynak trafosunun primer tarafı da bu gerilimdedir.',
            'Enerjili ölçüm (boşta sekonder gerilimi, primer akımı) gerektiğinde seri lamba ya da varyak ile ve tercihen ayırma trafosu üzerinden çalış. Tek elle ölç, diğer el cebinde ya da masadan uzakta.',
            '**Endüktif geri tepme**: Büyük bir sargıya DC uygulayıp (ör. bir pille süreklilik denemesi) ani olarak ayırırsan sargı yüzlerce volt üretebilir. Prob uçlarını tutarken sargıdan geçen akımı kesme; elinle uçları köprüleme.',
            'İzolasyon ölçeri (megger) 500–1000 V DC üretir: ölçüm sırasında uçlara dokunma, ölçüm sonrası sargıyı kısa devre ederek boşalt.',
            'Sıcak trafoya dokunmadan önce soğumasını bekle; çekirdek 80–100 °C olabilir.',
            'Yanık vernik ve izolasyon bandı dumanı zararlıdır; havalandır.',
          ],
        },
        { box: 'warn', title: 'Primer sigortasını büyütme, termik sigortayı köprüleme', text: 'Trafo sigortayı attırıyorsa sebebi kısa devre spir ya da sekonder tarafındaki kısa devredir. Daha büyük sigorta takmak ya da trafonun içindeki termik sigortayı tel ile köprülemek trafonun yanmasına, alev almasına ve yalıtım delinirse sekonder tarafa şebeke gerilimi geçmesine yol açar. Termik sigorta yalnız aynı değerde yenisiyle değiştirilir.' },
      ],
    },

    // ============================================================ 4
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: 'Teşhis, en basit ve en güvenli ölçümden (enerjisiz sargı direnci) başlayıp gerekirse enerjili ölçüme ilerler. Her sargıyı ayrı ayrı ölç ve not al; şema yoksa önce hangi uçların bir sargıya ait olduğunu süreklilik ile bul.' },
        {
          fig: svg(
            [
              // primer bobini (sola bombeli)
              `<path class="sk-s" d="M170 50 A12.5 12.5 0 0 0 170 75 A12.5 12.5 0 0 0 170 100 A12.5 12.5 0 0 0 170 125 A12.5 12.5 0 0 0 170 150"/>`,
              `<path class="sk-s" d="M186 44 V156 M192 44 V156"/>`,
              `<path class="sk-s" d="M208 75 A12.5 12.5 0 0 1 208 100 A12.5 12.5 0 0 1 208 125"/>`,
              line([[170, 50], [130, 50]]),
              `<rect class="hb-zone" x="100" y="44" width="30" height="12" rx="2"/><rect class="sk-s" x="100" y="44" width="30" height="12" rx="2"/>`,
              small(115, 36, 'termik sig.'),
              line([[100, 50], [60, 50], [60, 85]]),
              line([[170, 150], [60, 150], [60, 113]]),
              meter(60, 99, 'Ω'),
              small(42, 70, 'P1', 'end'),
              small(42, 160, 'P2', 'end'),
              small(110, 175, 'primer: yüzlerce Ω'),
              line([[208, 75], [300, 75], [300, 86]]),
              line([[208, 125], [300, 125], [300, 114]]),
              meter(300, 100, 'Ω'),
              small(318, 72, 'S1', 'start'),
              small(318, 134, 'S2', 'start'),
              small(300, 160, 'sekonder: 0,5–3 Ω'),
              `<path class="sk-s hb-dash" d="M60 50 V20 H420 V75"/>`,
              line([[300, 75], [420, 75]]),
              box(370, 90, 120, 50),
              small(430, 108, 'yalıtım (megger)'),
              small(430, 124, 'P ↔ S ↔ çekirdek'),
              small(430, 136, '> 100 MΩ'),
              tick(420, 75, 420, 90),
              small(240, 16, 'kesik çizgi: primer-sekonder yalıtım ölçümü'),
            ].join(''),
            500,
            185,
          ),
          caption: 'Trafo ölçüm noktaları: primer ve sekonder sargı dirençleri ayrı ayrı (enerjisiz), primer ile sekonder ve çekirdek arası yalıtım direnci 500 V megger ile. Küçük trafolarda primer içinde bant altında bir termik sigorta bulunur.',
        },
        { h: 'Ölçüm sırası' },
        {
          steps: [
            '**Uçları tanımla**: Multimetreyi süreklilik (bip) kipine al. Trafonun her ucunu diğerleriyle tek tek dene; birbiriyle bip veren uçlar aynı sargıdır. Orta uçlu (center tap) sekonderde üç uç birbirini görür: uçlar arası direnç, orta uçtan her uca olanın yaklaşık iki katıdır.',
            '**Sargı direnci (Ω kipi)**: Probları sargının iki ucuna koy. Önce probları birbirine değdirip sıfır okumayı (0,1–0,3 Ω) not et ve sonuçtan çıkar. Değerleri aşağıdaki tabloyla karşılaştır: OL → kopuk sargı ya da açık termik sigorta.',
            '**Termik sigorta kontrolü**: Primer OL ise sargının dış bandının altında, primer uçlarından birine seri bağlı küçük silindirik termik sigortayı ara. Bandı dikkatlice aç: sigortanın iki ucu arasında OL, sigorta ile sargının iç ucu arasında süreklilik varsa arıza yalnız sigortadadır (ama onu neyin attırdığını bul).',
            '**Yalıtım**: Megger 500 V DC ile primer-sekonder, primer-çekirdek ve sekonder-çekirdek arası: sağlam trafoda > 100 MΩ (çoğunlukla GΩ). Megger yoksa multimetrenin en yüksek Ω kademesi: OL görmelisin; birkaç MΩ bile görüyorsan şüphelen.',
            '**Kısa devre spir testi**: Sargı direnci kısa devre spiri genellikle **göstermez** (birkaç sarımın direnci binlerce sarım içinde kaybolur). Bunun için LCR metre (endüktans ve Q düşer), halka testi (salınım çabuk söner) ya da enerjili boşta akım testi gerekir.',
            '**Enerjili test (seri lamba ile)**: Sekonder boşta, primer seri lambayla şebekeye. Sağlam trafoda lamba sönük kalır (en çok tel hafif kızarır); kısa devre spirli trafoda lamba belirgin parlar. Sekonder boşta gerilimini AC V kipinde ölç: etiket değerinin %5–20 üstünde olmalı (boşta gerilim yüklü gerilimden yüksektir).',
            '**Boşta primer akımı**: Varyak ya da seri lamba ile (lamba sonra köprülenerek) multimetreyi AC A kipinde primere seri bağla. 20 VA trafo için 10–40 mA normal; 100 mA’i aşıyor ve trafo dakikalar içinde ısınıyorsa kısa devre spir var.',
          ],
        },
        {
          table: {
            head: ['Parça (tipik)', 'Primer / sargı direnci', 'Sekonder direnci', 'Not'],
            rows: [
              ['Şebeke trafosu 230 V / 12 V, 3–5 VA', '0,8–2 kΩ', '2–6 Ω', 'İnce tel, sık kopar'],
              ['Şebeke trafosu 230 V / 12 V, 20 VA', '150–400 Ω', '0,5–1,5 Ω', ''],
              ['Şebeke trafosu 230 V / 24 V, 100 VA', '20–50 Ω', '0,3–1 Ω', ''],
              ['Toroid 230 V, 300 VA', '3–10 Ω', '0,05–0,2 Ω', 'İlk enerji ani akımı yüksek'],
              ['Anahtarlamalı kaynak (ferrit) trafosu, primer', '0,2–2 Ω', 'mΩ düzeyi (≈ 0,0–0,1 okunur)', 'Direnç ölçümü yalnız kopukluğu gösterir'],
              ['Buck/boost bobini 10–100 µH', '10–200 mΩ', '–', 'Multimetre ≈ 0,0–0,2 Ω okur'],
              ['Ortak mod (common mode) giriş filtresi', 'Her sargı 0,1–2 Ω', 'İki sargı arası OL', 'Sargılar arası kısa devre olmamalı'],
              ['Röle bobini 12 V', '200–400 Ω', '–', 'bkz. **Röle arızası**'],
            ],
          },
        },
        { box: 'note', title: 'Tablo bir rehberdir', text: 'Sargı direnci trafonun gücüne, tel çapına ve üreticiye göre değişir. En güvenilir karşılaştırma aynı modelin sağlam bir örneği ya da ikiz devredeki aynı bobindir (ör. çok kanallı amplifikatörde her kanalın çıkış bobini). Ayrıca orta uçlu sekonderin iki yarısı birbirine çok yakın değer vermelidir (fark %5–10’dan az).' },
        { h: 'Halka (ringing) testi' },
        { p: 'Halka testi kısa devre spiri bulmanın en pratik yoludur, özellikle anahtarlamalı kaynak trafolarında ve yatay çıkış (flyback) trafolarında. Fikir basittir: sargıya paralel küçük bir kondansatör bağlanır (çoğunlukla test cihazının içinde), sargıya kısa bir darbe verilir ve osiloskopta oluşan sönümlü salınım izlenir. Sağlam bir sargının kalite faktörü (Q) yüksektir; salınım birçok periyot sürer. Tek bir kısa devre spir bile halkadaki kayıplar yüzünden Q’yu çok düşürür; salınım bir iki periyotta söner. Bu yüzden test, kısa devre sarım sayısı ne kadar az olursa olsun çok duyarlıdır.' },
        {
          fig: plot({
            series: [
              { fn: (x) => Math.exp((-Math.PI * x) / ring.Qok) * Math.cos(2 * Math.PI * x), label: `sağlam sargı (Q ≈ ${ring.Qok})`, n: 400 },
              { fn: (x) => Math.exp((-Math.PI * x) / ring.Qbad) * Math.cos(2 * Math.PI * x), label: `kısa devre spir (Q ≈ ${ring.Qbad})`, n: 400 },
            ],
            x0: 0, x1: 12, y0: -1.1, y1: 1.1,
            xlabel: 'zaman (salınım periyodu)', ylabel: 'gerilim (bağıl)',
            hlines: [{ y: 0.25, label: '%25' }],
            w: 460, h: 220,
          }),
          caption: `Halka testi: darbe sonrası sönümlü salınım. Sağlam sargıda genlik ≈ ${fmt(ring.nOk, 0)} periyotta %25’e iner; tek bir kısa devre spirde bu ≈ ${fmt(ring.nBad, 1)} periyotta olur.`,
        },
        { p: `Halka test cihazları sonucu çoğunlukla LED çubuğuyla gösterir: sağlam sargıda 6–10 LED, kısa devre spirde 0–2 LED yanar. Osiloskopla yapıyorsan: sargıya paralel 10–100 nF film kondansatör bağla, bir fonksiyon üretecinden 50–100 Hz kare dalgayı 1–10 kΩ dirençle uygula, kondansatör üstündeki salınımı izle. Genliğin %25’e düşene kadar geçen periyot sayısını say: n ≈ Q · ln4 / π. Tablodaki Q ${ring.Qok} için ≈ ${fmt(ring.nOk, 0)} periyot, Q ${ring.Qbad} için yalnız ≈ ${fmt(ring.nBad, 1)} periyot.` },
        { box: 'tip', title: 'Diğer sargıları açık bırak', text: 'Halka testi ve LCR ölçümünde trafonun diğer sargılarına bağlı kart elemanları (doğrultucu diyot, snubber, kondansatör) yük gibi görünüp sonucu bozar. Trafoyu karttan sökerek ya da en azından diğer sargıların bir ucunu kaldırarak ölç.' },
        { h: 'LCR metre ile endüktans ve Q' },
        { p: 'LCR metre sargının endüktansını (L) ve kalite faktörünü (Q) ya da seri direncini ölçer. Sağlam sargının L değeri etiket/şema değerine yakın ve Q yüksektir. Kısa devre spirde endüktans büyük oranda düşer (kısa devre halka akıyı dışarı iter) ve Q çöker. Ferrit çekirdeği kırık bobinde ise endüktans düşer ama Q çoğu zaman makul kalır; bu, iki arızayı ayırt etmeye yarar. Kırık çekirdeği gözle de görebilirsin.' },
        {
          table: {
            head: ['Belirti / ölçüm', 'Sağlam', 'Arızalı', 'Tanı'],
            rows: [
              ['Sargı direnci', 'Tablodaki aralıkta', 'OL', 'Kopuk sargı / termik sigorta açık'],
              ['Sargı direnci', 'Tablodaki aralıkta', 'Belirgin düşük (ör. %30 az)', 'Çok sayıda sarım kısa devre'],
              ['Endüktans (LCR, 1 kHz)', 'Etiket ± %20', '%50 ve daha fazla düşük', 'Kısa devre spir ya da kırık çekirdek'],
              ['Q (LCR) / halka testi', 'Q > 10, çok periyot', 'Q < 3, 1–2 periyot', 'Kısa devre spir'],
              ['Yalıtım (500 V)', '> 100 MΩ', '< 2 MΩ', 'Yalıtım delinmiş: trafo değişir'],
              ['Seri lamba, sekonder boşta', 'Lamba sönük', 'Lamba parlak', 'Kısa devre spir ya da sekonder tarafında kısa devre'],
              ['Boşta primer akımı (20 VA)', '10–40 mA', '> 100 mA, hızlı ısınma', 'Kısa devre spir'],
              ['Sekonder boşta gerilim', 'Etiket +%5–20', 'Belirgin düşük', 'Kısa devre spir (ya da yanlış uç)'],
            ],
          },
        },
        { h: 'Vızıltı ve ısınan çekirdek' },
        { p: 'Trafonun sesi iki kaynaktan gelir: çekirdek saçlarının manyetik alanla boyunun çok az değişmesi (manyetostriksiyon, 100 Hz uğultu) ve gevşek saçların birbirine çarpması. Uğultu artmışsa sırayla şunlara bak: (1) Yük çok mu? Sekonder akımını ölç. (2) Köprünün bir diyotu açık mı? Diyot kipinde dört diyotu tek tek ölç (0,45–0,7 V bir yönde, OL diğer yönde). Açık diyot DC bileşen yaratır, trafo vızıldar ve ısınır. (3) Giriş gerilimi doğru mu (115/230 V seçici)? (4) Saç paketinin cıvataları ve kelepçesi gevşek mi? (5) Bunların hiçbiri değilse kısa devre spir. Çekirdeğin sargıdan daha sıcak olması aşırı akı (aşırı gerilim/DC bileşen) işaretidir; sargının çekirdekten sıcak olması aşırı akım ya da kısa devre spir işaretidir.' },
        {
          example: {
            title: 'Boşta sekonder gerilimi doğru mu?',
            q: `Etiketi ${ex2.Vp} V / ${ex2.Vsn} V olan trafonun sekonderinde boşta ${fmt(ex2.Vs0, 1)} V AC ölçtün. Trafo sağlam mı? Köprü ve filtreden sonra boşta DC gerilim ne olur?`,
            given: [`Primer ${ex2.Vp} V`, `Etiket sekonder ${ex2.Vsn} V (anma yükünde)`, `Ölçülen boşta sekonder ${fmt(ex2.Vs0, 1)} V`],
            steps: [
              `Boşta gerilim, anma değerinden %${fmt(ex2.reg, 0)} yüksek. Küçük trafolarda boşta %10–20 fazla gerilim normaldir (sargı direnci yükte gerilim düşümü yapar).`,
              `Dönüştürme oranı ≈ ${ex2.Vp} / ${fmt(ex2.Vs0, 1)} ≈ ${fmt(ex2.ratio, 1)}. Kısa devre spirde sekonder gerilimi düşer; burada düşüklük yok.`,
              `Köprü (iki diyot ≈ 1,4 V düşüm) ve filtre kondansatöründen sonra boşta DC ≈ ${fmt(ex2.Vs0, 1)} × √2 − 1,4 ≈ ${fmt(ex2.Vdc, 1)} V olur. 12 V regülatörün girişinde bu değeri görmek normaldir.`,
            ],
            result: 'Trafo sağlam görünüyor. Gerilim düşüklüğü şikâyeti varsa yük altında ölç ve köprüyü, filtre kondansatörünü kontrol et.',
          },
        },
      ],
    },

    // ============================================================ 5
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: 'Önce kök neden' },
        { p: 'Trafo ya da bobin arızası çoğu zaman bir sonuçtur. Değiştirmeden önce: sekonderdeki köprü diyotu (diyot kipinde dört yön), filtre kondansatörünü (kısa devre ve ESR), yükü (sekonder hattın toprağa direnci) ve giriş gerilimi seçicisini kontrol et. Anahtarlamalı kaynakta trafo/bobin değişiyorsa MOSFET’i, akım algılama direncini ve snubber devresini de ölç (bkz. **Kısa devre MOSFET, transistör ve köprü diyot**).' },
        { h: 'Termik sigortayı değiştirme (küçük şebeke trafoları)' },
        {
          steps: [
            'Primer sargının dış izolasyon bandını keskin olmayan bir aletle (plastik spatula) dikkatlice aç. İnce primer telini kesme.',
            'Termik sigortayı bul: genellikle 8–15 mm uzunluğunda metal ya da seramik silindir, üstünde açılma sıcaklığı yazar (ör. 115 °C, 130 °C, 135 °C) ve akımı (ör. 1 A, 2 A).',
            'Aynı açılma sıcaklığı ve aynı ya da daha yüksek akım değerinde yenisini al. **Daha yüksek sıcaklıklı sigorta takma**: sargı yalıtımı o sıcaklığa dayanmayabilir.',
            'Termik sigortalar lehimlenirken ısıdan açılabilir. Bağlantıyı **sıkma (crimp) yüksüğüyle** yap ya da lehimleyeceksen bacağı sigortaya yakın yerden pense ile tutarak ısıyı emdir, çok kısa sürede lehimle.',
            'İnce sargı telinin vernikli ucunu kazıyarak ya da havyayla vernik yakarak aç, lehimle; bağlantıyı makaron ile yalıt.',
            'Sigortayı ve bağlantıyı sargıya yakın yerleştir (sargı ısısını algılamalı), izolasyon bandıyla yeniden sar.',
            'Sargı direncini yeniden ölç; sonra seri lambayla boşta dene.',
          ],
        },
        { box: 'warn', title: 'Termik sigorta açıldıysa', text: 'Termik sigorta trafonun aşırı ısındığını söyler. Kısa devre spir yoksa nedeni sekonderdeki aşırı yük, kısa devre köprü/kondansatör ya da havasız montajdır. Bunu bulmadan sigortayı değiştirmek, birkaç gün içinde aynı arızanın dönmesi demektir. Kısa devre spirli trafonun sigortasını değiştirmek ise hiçbir şeyi çözmez.' },
        { h: 'Trafo ya da bobin değiştirme' },
        {
          list: [
            '**Şebeke trafosu**: Aynı primer gerilim (230 V, 50 Hz), aynı sekonder gerilim(ler) ve en az aynı güç (VA). Orta uçlu mu, çift sekonderli mi? Kart üstü (PCB) trafoda bacak düzeni ve gövde ölçüsü uymalı; uymuyorsa trafoyu kart dışına vidalayıp kablolarla bağla, kabloları yalıt ve sabitle.',
            '**Anahtarlamalı kaynak trafosu**: Sarım sayıları, hava aralığı, sargı düzeni ve yalıtım (primer-sekonder arası takviyeli yalıtım, sızma mesafesi) güvenlik için kritiktir. Yalnız aynı parça numaralı yedek ya da aynı modelden sökülmüş sağlam trafo kullanılır. Rastgele sarım yapma.',
            '**Güç bobini (buck/boost)**: Aynı endüktans (L), **doyma akımı (I_sat)** devre akımının en az %30 üstü, **DC direnci (DCR)** aynı ya da daha düşük, aynı tip (ekranlı/ekransız) ve ölçü. Düşük I_sat’lı bobin yükte doyuma girer, MOSFET’i yakar.',
            '**Ortak mod filtre bobini**: Aynı endüktans ve akım; sargı yönü (nokta işaretleri) doğru takılmalı, yoksa filtre etkisi kaybolur.',
            '**Sargı onarımı**: Kopukluk dış sarımda ve görünür yerdeyse (çoğunlukla terminal ucunda) tel ucunu bulup birkaç sarım açarak yeniden terminale lehimlemek mümkündür. Kopukluk sargının içindeyse ya da kısa devre spir varsa küçük trafolarda yeniden sarmak ekonomik değildir; değiştir.',
          ],
        },
        { h: 'Sökme ve takma' },
        {
          steps: [
            'Trafo bacakları kalın ve kart bakırı geniştir: havyayı 360–380 °C’ye ve geniş uca ayarla, bol flux ve biraz taze lehim ekle, pompa ile her bacağı tek tek temizle. Ağır trafolarda gerekirse iki kişi çalış.',
            'Trafo cıvatayla ya da yapıştırıcıyla sabitlenmişse önce onu çöz; bacaklara kaldıraç uygulama, ped ve yol kalkar.',
            'Yenisini takarken bacakların deliklere tam oturduğundan emin ol. Ağır trafo ve bobinleri kart üzerinde silikon ya da kelepçe ile sabitle; titreşim lehimi çatlatır.',
            'Lehimi bol ve parlak yap: bacağın etrafında tam bir koni, deliğin içine de akmış. Mat, çatlak halka bırakma.',
            'Gevşek saç paketi vızıldıyorsa cıvataları sık, gerekirse saçların arasına ince trafo verniği ya da epoksi uygula ve kurumaya bırak.',
          ],
        },
        {
          calc: {
            title: 'Direnç yöntemiyle sargı sıcaklığı (bakır)',
            inputs: [
              { k: 'rc', label: 'Soğuk sargı direnci', v: ex1.Rc, unit: 'Ω' },
              { k: 'tc', label: 'Soğukken ortam sıcaklığı', v: ex1.Tc, unit: '°C' },
              { k: 'rh', label: 'Çalıştıktan hemen sonra direnç', v: ex1.Rh, unit: 'Ω' },
              { k: 'cls', label: 'Yalıtım sınıfı', v: 'B', options: [['A', 'A (105 °C)'], ['E', 'E (120 °C)'], ['B', 'B (130 °C)'], ['F', 'F (155 °C)'], ['H', 'H (180 °C)']] },
            ],
            out: (v) => {
              const rc = Number(v.rc);
              const rh = Number(v.rh);
              const tc = Number(v.tc);
              if (!(rc > 0) || !(rh > 0) || !Number.isFinite(tc)) return 'Dirençler 0’dan büyük ve sıcaklık bir sayı olmalı.';
              const lim = CLASSES[v.cls] || 130;
              const dT = tempRise(rc, rh, tc);
              const th = tc + dT;
              if (dT < 0) return `Sıcak direnç soğuktan küçük çıktı (ΔT ≈ ${fmt(dT, 1)} °C): ölçüm hatası olabilir. Prob sıfırını düşmeyi ve aynı uçlardan ölçmeyi kontrol et.`;
              const margin = lim - th;
              return `Ortalama sargı sıcaklığı ≈ ${fmt(th, 0)} °C (artış ${fmt(dT, 0)} °C). Sınıf ${v.cls} sınırı ${lim} °C → pay ${fmt(margin, 0)} °C. ${margin < 0 ? 'Sınır aşılmış: aşırı yük ya da kısa devre spir; trafo bu şekilde kullanılamaz.' : margin < 20 ? 'Sınıra yakın: yükü, havalandırmayı ve kısa devre spiri kontrol et; sargının en sıcak noktası ortalamadan 10–15 °C daha sıcaktır.' : 'Kabul edilebilir.'}`;
            },
          },
        },
        {
          example: {
            title: 'Trafo içeriden ne kadar ısınıyor?',
            q: `Sekonderi ${ex1.Rc} Ω (${ex1.Tc} °C’de) olan bir trafoyu anma yükünde 1 saat çalıştırdın. Enerjiyi kestikten hemen sonra sekonder direnci ${fmt(ex1.Rh, 2)} Ω ölçtün. Sargı kaç °C?`,
            given: [`R_soğuk = ${fmt(ex1.Rc, 2)} Ω, T_soğuk = ${ex1.Tc} °C`, `R_sıcak = ${fmt(ex1.Rh, 2)} Ω`, 'Bakır için 234,5 sabiti'],
            steps: [
              'Bakırın direnci sıcaklıkla doğrusal artar: ΔT = (R_sıcak / R_soğuk − 1) · (234,5 + T_soğuk).',
              `ΔT = (${fmt(ex1.Rh, 2)} / ${fmt(ex1.Rc, 2)} − 1) × (234,5 + ${ex1.Tc}) ≈ ${fmt(ex1.dT, 1)} °C.`,
              `Ortalama sargı sıcaklığı ≈ ${ex1.Tc} + ${fmt(ex1.dT, 1)} ≈ ${fmt(ex1.Th, 0)} °C. Sınıf B (130 °C) için rahat bir pay var.`,
            ],
            result: `Sargı ortalaması ≈ ${fmt(ex1.Th, 0)} °C: normal. Aynı ölçümde direnç %40–50 artsaydı sargı 130 °C’ye yaklaşırdı.`,
          },
        },
      ],
    },

    // ============================================================ 6
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { p: 'Yeni ya da onarılmış trafoyu ilk kez doğrudan şebekeye bağlama. Bir sargı yanlış bağlandıysa, kısa devre sürüyorsa ya da yeni trafo kusurluysa seri lamba seni ve kartı korur.' },
        {
          fig: svg(
            [
              small(30, 46, 'L', 'middle'),
              small(30, 156, 'N', 'middle'),
              line([[40, 42], [110, 42]]),
              `<circle class="sk-s" cx="130" cy="42" r="18"/><path class="sk-s" d="M117 29 L143 55 M117 55 L143 29"/>`,
              small(130, 16, `seri lamba ${lamp.P} W`),
              line([[148, 42], [230, 42], [230, 60]]),
              `<path class="sk-s" d="M230 60 A10 10 0 0 0 230 80 A10 10 0 0 0 230 100 A10 10 0 0 0 230 120 A10 10 0 0 0 230 140"/>`,
              `<path class="sk-s" d="M244 56 V144 M250 56 V144"/>`,
              `<path class="sk-s" d="M264 70 A10 10 0 0 1 264 90 A10 10 0 0 1 264 110 A10 10 0 0 1 264 130"/>`,
              line([[230, 140], [230, 152], [40, 152]]),
              line([[264, 70], [340, 70], [340, 86]]),
              line([[264, 130], [340, 130], [340, 114]]),
              meter(340, 100, 'V'),
              small(360, 104, 'AC V: boşta gerilim', 'start'),
              small(360, 70, 'sekonder boşta', 'start'),
              small(250, 180, 'sağlam: lamba sönük / hafif kızarır · kısa devre spir: lamba parlak'),
            ].join(''),
            500,
            190,
          ),
          caption: `Seri lamba ile ilk enerji: ${lamp.P} W akkor ampul (sıcak direnci ≈ ${fmt(lamp.R, 0)} Ω) en kötü durumda akımı ≈ ${fmt(lamp.Imax * 1000, 0)} mA ile sınırlar.`,
        },
        {
          steps: [
            '**Enerjisiz son kontrol**: Sargı dirençleri, primer-sekonder yalıtımı (megger ya da en yüksek Ω kademesi), sekonder hattının toprağa direnci.',
            '**Seri lamba, sekonder boşta**: Lamba ilk anda kısa bir parlama yapabilir (ani mıknatıslanma akımı, özellikle toroidde), sonra sönük kalmalı. Sürekli parlaksa hemen çek.',
            '**Boşta sekonder gerilimi**: AC V kipinde, etiket değerinin %5–20 üstü. Orta uçlu sekonderde iki yarı eşit olmalı (fark < %2–3).',
            '**Boşta ısınma**: 10–15 dakika boşta çalıştır. Trafo ılık olmalı (ortamın 10–15 °C üstü). Isınıyorsa kısa devre spir sürüyor ya da yanlış giriş gerilimi.',
            '**Kartla birlikte**: Lambayı devrede tutarak kartı bağla. Lamba sönük kalıyorsa lambayı çıkar, normal şebekeye geç.',
            '**Yük altında**: Anma yükünde sekonder gerilimini ve primer akımını ölç. Sekonder gerilim etiket değerine yakın olmalı; 30–60 dakika sonra sargı sıcaklığını direnç yöntemiyle ya da termometreyle kontrol et.',
            '**Ses kontrolü**: Hafif, düzgün 100 Hz uğultu normal; tıkırdama ya da gürültülü vızıltı varsa saç sıkılığını ve DC bileşeni (köprü) tekrar kontrol et.',
            '**Anahtarlamalı kaynakta**: Bobin/trafo değişiminden sonra akım sınırlı besleme ya da seri lamba ile başla; çıkış gerilimini, MOSFET ve bobin sıcaklığını kontrol et. Bobin ötüyorsa yükü ve geri beslemeyi incele.',
          ],
        },
        {
          table: {
            head: ['Test', 'Sağlam / kabul', 'Ret'],
            rows: [
              ['Seri lamba, boşta', 'Lamba sönük', 'Lamba sürekli parlak'],
              ['Boşta sekonder gerilimi', 'Etiket +%5–20', 'Etiketin altında'],
              ['Boşta primer akımı (20 VA)', '10–40 mA', '> 100 mA'],
              ['Yalıtım (500 V)', '> 100 MΩ', '< 2 MΩ'],
              ['Yükte sargı sıcaklığı', 'Sınıf sınırının en az 20 °C altı', 'Sınıf sınırına yakın ya da üstü'],
            ],
          },
        },
        {
          example: {
            title: 'Ferrit trafoda LCR ölçümü',
            q: `Anahtarlamalı kaynak trafosunun primeri şemada ${ex3.Lnom} µH. LCR metre 10 kHz’de ${ex3.Lmeas} µH ve Q ≈ ${fmt(ex3.Qmeas, 1)} gösteriyor (sağlam benzerinde Q ≈ ${ex3.Qnom}). Sargı direnci 0,6 Ω, normal. Karar?`,
            given: [`Beklenen L = ${ex3.Lnom} µH, Q ≈ ${ex3.Qnom}`, `Ölçülen L = ${ex3.Lmeas} µH, Q ≈ ${fmt(ex3.Qmeas, 1)}`, 'Diğer sargılar karttan ayrılmış'],
            steps: [
              `Endüktans ≈ %${fmt(ex3.drop, 0)} düşmüş. Bu tek başına kırık çekirdek ya da kısa devre spir olabilir.`,
              'Q da çökmüş (30 → 1,5). Kırık çekirdekte Q çoğu zaman makul kalır; Q’nun bu kadar düşmesi kısa devre halkasındaki kayıpları gösterir.',
              'Sargı direncinin normal çıkması beklenen bir durum: birkaç kısa devre sarım DC dirençte görünmez.',
            ],
            result: 'Kısa devre spir. Trafo aynı parça numaralı yedekle değiştirilir; MOSFET, akım algılama direnci ve snubber da kontrol edilir.',
          },
        },
      ],
    },

    // ============================================================ 7
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Sargı direnci normal diye trafoya "sağlam" demek', text: 'Kısa devre spir sargı direncini çoğu zaman ölçülemeyecek kadar az değiştirir. Direnç ölçümü yalnız kopuk sargıyı kesin gösterir. Trafo ısınıyor ya da vızıldıyorsa LCR/halka testi veya seri lamba ile boşta testi yap.' },
        { box: 'mistake', title: 'Termik sigortayı tel ile köprülemek', text: 'Termik sigorta trafonun yangın korumasıdır. Köprülenince bir sonraki aşırı yükte sargı yanar, vernik alev alabilir ve primer-sekonder yalıtımı delinebilir. Aynı sıcaklık ve akım değerinde yenisini tak, onu neyin attırdığını bul.' },
        { box: 'mistake', title: 'Bobini yalnız endüktansına bakarak değiştirmek', text: '22 µH yazan iki bobinden biri 1 A’de, diğeri 5 A’de doyuma girebilir. Doyma akımı (I_sat) düşük bobin yükte endüktansını kaybeder, akım sıçrar, MOSFET ve diyot yanar. L, I_sat, DCR ve ekranlama birlikte seçilir.' },
        { box: 'mistake', title: 'Trafoyu ters bağlamak', text: 'Sekonder uçlarını şebekeye bağlamak (ör. 12 V sargıya 230 V) sargıyı anında yakar ve primerde binlerce volt üretebilir. Uçları önce enerjisiz ölçerek tanımla: yüksek dirençli sargı primerdir.' },
        { box: 'mistake', title: 'Sekonder tarafı kontrol etmeden trafo değiştirmek', text: 'Trafoyu yakan kısa devre köprü ya da kondansatör yerinde duruyorsa yeni trafo da kısa sürede ısınır ve termik sigortası açılır. Köprüyü, filtre kondansatörünü ve yükü ölçmeden yeni trafo takma.' },
        { h: 'Tamir mi, değişim mi?' },
        { p: 'Termik sigortası açılmış, sargısı sağlam küçük şebeke trafosu ucuz ve hızlı bir tamirdir. Dış uçta kopmuş sargı ucu da onarılabilir. Kısa devre spir, içeride kopmuş sargı ya da delinmiş yalıtım varsa trafo değişir: yeniden sarma ancak büyük, pahalı ve bulunamayan trafolarda (eski amplifikatör, endüstriyel cihaz) ve deneyimli bir sargıcı tarafından yapılmalıdır. Anahtarlamalı kaynak trafosu yalnız birebir yedekle değiştirilir; yedeği bulunmayan ucuz bir adaptörde yeni adaptör almak çoğu zaman daha güvenlidir, çünkü trafo primer-sekonder yalıtımının güvenliği doğrulanamaz.' },
        { h: 'Bakım ve önleme' },
        {
          list: [
            'Trafonun çevresinde hava dolaşımı bırak; kapalı kutularda havalandırma deliklerini kapatma.',
            'Sekonder yükünü anma değerinde tut; trafoyu sürekli %100 yükte çalıştırmak ömrünü kısaltır.',
            'Giriş gerilimi seçicili cihazlarda (115/230 V) seçiciyi kontrol et, gerekirse sabitle.',
            'Ağır trafo ve bobinleri kart üzerinde mekanik olarak sabitle (kelepçe, silikon), lehimleri düzenli kontrol et.',
            'Toroid trafolarda ani akım sigortayı attırıyorsa ani akım sınırlayıcı (NTC termistör ya da yumuşak başlatma devresi) kullan; sigortayı büyütme.',
            'Nemli ortamdaki trafolar için vernik ya da emprenye uygulanmış tipleri tercih et.',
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
            'Trafo/bobin arızası üç türdür: kopuk sargı (çoğunlukla termik sigorta), kısa devre spir ve yalıtım arızası.',
            'Sargı direnci yalnız kopukluğu kesin gösterir; kısa devre spir için LCR (L ve Q düşer), halka testi ya da seri lamba ile boşta akım testi gerekir.',
            'Kısa devre spir, kısa devre edilmiş tek sarımlık bir sekonder gibi davranır: boşta ısınma, vızıltı, düşük çıkış.',
            'Vızıltı ve ısınmada önce yükü, köprünün açık diyotunu (DC bileşen), giriş gerilimi seçicisini ve gevşek saçları kontrol et.',
            'Yalıtım 500 V megger ile ölçülür; sağlam trafoda > 100 MΩ, birkaç MΩ bile tehlike işaretidir.',
            'Termik sigorta yalnız aynı sıcaklık/akım değerindeki yenisiyle değiştirilir ve kök neden (aşırı yük, kısa devre) bulunur.',
            'Bobin değişiminde L ile birlikte doyma akımı (I_sat), DCR ve ekranlama eşleşmelidir.',
            'İlk enerji seri lamba ile; boşta gerilim, boşta akım ve ısınma kontrol edilir.',
          ],
        },
        {
          check: [
            { q: '230 V / 12 V küçük bir trafonun primerinde OL ölçtün, sekonder 1,2 Ω. İlk nereye bakarsın?', a: 'Primer sargının dış bandının altındaki termik sigortaya. Küçük trafolarda primer kopukluğunun en sık nedeni açılmış termik sigortadır; sonra onu neyin attırdığını (aşırı yük, kısa devre köprü/kondansatör) ararsın.' },
            { q: 'Trafo boştayken ısınıyor ve vızıldıyor ama sargı dirençleri normal. Neden direnç ölçümü yetmez, ne yaparsın?', a: 'Birkaç sarımlık kısa devre, binlerce sarımlık sargının direncini fark edilmeyecek kadar az değiştirir. LCR metre ile L ve Q’ya, halka testine ya da seri lamba ile boşta akıma bakarsın.' },
            { q: 'Halka testinde sağlam sargı ile kısa devre spirli sargının görüntüsü nasıl farklıdır?', a: 'Sağlam sargıda sönümlü salınım çok periyot sürer (Q yüksek); kısa devre spirde salınım 1–2 periyotta söner (Q çok düşük).' },
            { q: 'Köprü doğrultucunun bir diyotu açık devre olursa trafoya ne olur?', a: 'Devre yarım dalgaya düşer, sekonderden tek yönlü (DC bileşenli) akım geçer, çekirdek doyuma yaklaşır: trafo vızıldar, ısınır, çıkış düşer.' },
            { q: 'Bir sargının soğuk direnci 2,0 Ω (20 °C), çalıştıktan sonra 2,36 Ω. Sargı ortalama kaç °C?', a: `ΔT = (2,36/2,0 − 1) × 254,5 ≈ ${fmt(ex1.dT, 0)} °C; sargı ≈ ${fmt(ex1.Th, 0)} °C.` },
            { q: 'Buck dönüştürücüdeki 22 µH bobini aynı endüktansta ama daha küçük bir bobinle değiştirdin; yükte MOSFET ısınıp yandı. Neden?', a: 'Yeni bobinin doyma akımı (I_sat) düşüktür; yük akımında çekirdek doyar, endüktans çöker, akım sıçrar ve MOSFET aşırı akımla yanar.' },
            { q: 'Seri lamba testinde sekonder boştayken lamba sürekli parlak yanıyor. Olası nedenler neler?', a: 'Trafoda kısa devre spir, sekonder tarafında kısa devre (köprü/kondansatör bağlıysa) ya da trafo yanlış uçlardan bağlanmış/yanlış giriş gerilimi seçimi.' },
          ],
        },
      ],
    },
  ],
};
