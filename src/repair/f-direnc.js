// Tamir Atölyesi — Yanmış veya değeri kaçmış direnç
import { svg, line, res, text, small, box, tick, probe, gnd, ic } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar (metindeki sayılar buradan gelir)
// E24 serisi (bir onluk)
const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
const nextE24 = (r) => {
  const dec = 10 ** Math.floor(Math.log10(r));
  const m = r / dec;
  const v = E24.find((x) => x >= m - 1e-9);
  return v ? v * dec : 10 * dec;
};
const stdPowers = [0.125, 0.25, 0.5, 1, 2, 3, 5];
const pickPower = (p) => stdPowers.find((x) => x >= 2 * p) || null;
const wName = (w) => ({ 0.125: '⅛', 0.25: '¼', 0.5: '½' })[w] || String(w);

// Örnek 1: 12 V'tan LED sürme
const ex1 = { V: 12, Vf: 2.0, I: 0.02 };
ex1.R = (ex1.V - ex1.Vf) / ex1.I;
ex1.Rs = nextE24(ex1.R);
ex1.Ir = (ex1.V - ex1.Vf) / ex1.Rs;
ex1.P = ex1.Ir ** 2 * ex1.Rs;
ex1.Pr = pickPower(ex1.P);

// Örnek 2: devre içinde paralel yol
const ex2 = { R1: 10000, Rpar: 4700 };
ex2.meas = (ex2.R1 * ex2.Rpar) / (ex2.R1 + ex2.Rpar);

// Kalkış (start-up) direnci: 325 V bulk -> PWM entegresi VCC
const st = { Vbus: 325, Vcc: 16, R: 330e3, Rdrift: 1.2e6, Ineed: 0.5e-3 };
st.I = (st.Vbus - st.Vcc) / st.R;
st.P = st.I ** 2 * st.R;
st.Id = (st.Vbus - st.Vcc) / st.Rdrift;
st.Rmax = (st.Vbus - st.Vcc) / st.Ineed;

// SMD 1206 gerilim sınırı: tek direnç 200 V, zincir 3 adet
const chain = { n: 3, R: 110e3, V: 325 };
chain.Vper = chain.V / chain.n;
chain.Pper = chain.Vper ** 2 / chain.R;

// Örnek 3: emniyet (fusible) direnci, 10 Ω, ani akım
const fr = { R: 10, Vpk: 325 };
fr.Ipk = fr.Vpk / fr.R;

export default {
  sections: [
    // ============================================================ 1
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Direnç arızası tezgâha genellikle iki kılıkta gelir. Birincisi **gözle görülen yanık**: direncin gövdesi kararmış, boyası kabarmış, renk halkaları kahverengi-siyah bir lekeye dönmüş, altındaki kart sararmış ya da kömürleşmiş. Bazen gövde ortadan çatlamış, bir ucu tamamen kopmuş olur. İkincisi **sessiz arıza**: direnç dışarıdan kusursuz görünür ama değeri kaçmıştır, yani zamanla yükselmiş ya da tamamen açık devre (OL) olmuştur. İkinci tür daha sinsidir; çünkü göz muayenesinde atlanır ve ancak ölçümle bulunur.' },
        { p: 'Kullanıcının şikâyeti çoğu zaman parçanın adını vermez. "Cihaz hiç açılmıyor", "LED yanmıyor", "adaptör tık tık edip duruyor", "fişe takınca bir koku geldi, sonra bir daha çalışmadı", "ekran bazen geç açılıyor, ısınınca düzeliyor" gibi cümleler duyarsın. Bunların arkasında sıkça bir direnç vardır. Özellikle şu dört durum çok yaygındır:' },
        {
          list: [
            '**Anahtarlamalı güç kaynağında kalkış (start-up) direnci yükselmiş**: Adaptör ya da TV besleme kartı ilk anda hiç çalışmaz, ya da birkaç saniye bekledikten sonra zorlanarak açılır. Yüksek değerli (100 kΩ – 1 MΩ) ve yüksek gerilim altında duran direnç yıllar içinde değerini kaybeder.',
            '**Emniyet direnci (fusible resistor) açılmış**: Şebeke girişinde ya da bir güç hattında sigorta görevi gören düşük değerli (1–22 Ω) direnç açık devre olmuştur; arkasında neredeyse her zaman bir kısa devre vardır.',
            '**Akım sınırlama direnci yanmış**: LED dizisi, röle bobini, transistör bazı veya zener besleme hattındaki direnç kararmıştır; yük kısa devre olmuş ya da direnç başından beri düşük güçlü seçilmiştir.',
            '**Akım algılama (shunt) direnci açılmış**: 0,1–1 Ω arası, çoğunlukla R10, R22, R47 gibi kodlu direnç; MOSFET kısa devre olunca aşırı akımla birlikte kopar.',
          ],
        },
        { h: 'Gözle, burunla ve dokunarak ilk muayene' },
        { p: 'Kartı enerjisiz ve kondansatörleri boşaltılmış hâlde iyi bir ışık ve büyüteç altında incele. Yanık direnç kendini çoğunlukla belli eder: halkalar renk değiştirir, gövdede kılcal çatlaklar oluşur, kartın arkasında, direncin bacaklarının altında kahverengi bir halka görünür. Uzun süre sıcak çalışan dirençlerde kart kahverengileşir ama direnç sağlam olabilir; bu, **parçanın sınırda çalıştığının** işaretidir ve not edilmelidir. Yanık reçine ve boya kokusu, kondansatör elektrolit kokusundan farklıdır: daha keskin, "yanmış vernik" gibidir.' },
        { p: 'SMD dirençlerde yanık daha zor görülür: üstteki siyah lak kabarır, beyaz kod yazısı silinir ya da parça ortadan ikiye çatlar. Bir SMD direncin ortasında ince bir çizgi görüyorsan bu çoğu zaman mekanik ya da termal çatlaktır. Kartın eğildiği yerlerde (konnektör yanı, vida deliği yanı) çatlak SMD direnç sık görülür.' },
        { box: 'tip', title: 'Yanık direnç bir sonuçtur', text: 'Direnç kendi kendine yanmaz: ya üstünden olması gerekenden fazla akım geçmiştir ya da yanlış (düşük güçlü) seçilmiştir. Yanık bir direnç gördüğünde ilk sorunun "bunu ne yaktı?" olmalı. Bu soruyu cevaplamadan direnci değiştirirsen yenisi de saniyeler içinde yanar.' },
        { p: 'Yukarıdaki **3B tezgâhta** adımları izle: önce görsel muayene, sonra devre dışında ölçüm, sonra yük tarafında kısa devre arama sırası canlandırılıyor. Ayrıca **🔬 Simülatörde dene** düğmesiyle LED + direnç devresinde açık devre olmuş direnci ölçerek bulabilirsin.' },
      ],
    },

    // ============================================================ 2
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: 'Direncin görevi basittir: üstünden geçen akımı sınırlamak ya da bir gerilimi bölmek. Bunu yaparken üzerindeki enerjiyi ısıya çevirir. Harcanan güç şu formüllerle bulunur:' },
        { formula: 'P = I² · R = U² / R = U · I', where: 'P: direncin harcadığı güç (W), I: akım (A), U: direncin uçları arasındaki gerilim (V), R: direnç (Ω)' },
        { p: 'Bir direncin üstünde yazan güç değeri (¼ W, ½ W, 1 W...) genellikle 70 °C ortam sıcaklığı için verilir. Ortam ısındıkça izin verilen güç düşer (**derating**). Kapalı bir adaptör kutusunun içi kolayca 60–80 °C olur; kâğıt üzerinde yeterli görünen ¼ W direnç orada aslında sınırdadır.' },
        {
          fig: plot({
            series: [{ pts: [[0, 100], [70, 100], [155, 0], [180, 0]], label: 'izin verilen güç (%)' }],
            x0: 0, x1: 180, y0: 0, y1: 110,
            xlabel: 'ortam sıcaklığı (°C)', ylabel: 'anma gücü (%)',
            vlines: [{ x: 70, label: '70 °C' }],
            marks: [{ x: 110, y: 100 * (155 - 110) / 85, label: `110 °C → %${Math.round((100 * (155 - 110)) / 85)}` }],
            w: 440, h: 210,
          }),
          caption: 'Tipik bir film direncin güç azaltma (derating) eğrisi: 70 °C üstünde izin verilen güç doğrusal olarak düşer, yaklaşık 155 °C’de sıfıra iner.',
        },
        { h: 'Bozulma mekanizmaları' },
        {
          list: [
            '**Aşırı akım (ani yanma)**: Arkadaki yük kısa devre olur (transistör, MOSFET, kondansatör, LED, entegre), direnç birden anma gücünün onlarca katını harcar ve saniyeler içinde kararır ya da açılır.',
            '**Sürekli aşırı ısı (yavaş yanma)**: Direnç tasarımda sınırda seçilmiştir; yıllarca sıcak çalışır, karta ısı verir, sonunda film tabakası oksitlenir ve değeri yükselip açılır.',
            '**Yüksek gerilim stresi**: Her direncin bir **en yüksek çalışma gerilimi** vardır (¼ W film direnç için tipik 250 V, 1206 SMD için 200 V, 0805 için 150 V, 0603 için 50–75 V). Yüksek değerli direnç gücü düşük olsa bile bu gerilimi aşarsa film tabakasında mikro arklar oluşur, değer zamanla yükselir. Kalkış dirençlerinin bozulmasının ana nedeni budur.',
            '**Darbe (surge) akımı**: Şebekeye ilk takışta bulk kondansatör boşken akan ani akım, yıldırım/şebeke darbeleri; özellikle giriş direnci ve emniyet direncinde.',
            '**Nem ve korozyon**: Yüksek değerli (MΩ) dirençlerde yüzey kaçağı ve uç korozyonu; SMD dirençlerde gümüş uçların sülfürlenmesi (kükürtlü ortamlarda değerin açık devreye gitmesi).',
            '**Mekanik çatlama**: Kartın bükülmesi, düşme, titreşim; SMD dirençlerde lehim ile gövde arasında çatlak. Telli büyük dirençlerde (5 W, 10 W seramik) lehim ekleminde çatlak (bkz. **Soğuk ve çatlak lehim**).',
            '**Üretim hatası / yanlış seçim**: Gerekenden düşük güçlü direnç, karta yapışık monte edilmiş sıcak direnç, yanlış değer.',
          ],
        },
        { h: 'Zincirleme arızalar: kim kimi bozdu?' },
        { p: 'Direnç arızası çoğu zaman bir zincirin halkasıdır. İki yön vardır: (1) **Başka bir parça direnci yaktı**: MOSFET savak-kaynak kısa devre olunca kaynaktaki akım algılama direnci (ör. 0,33 Ω) ve kapı (gate) direnci (ör. 22 Ω) birlikte yanar; köprü diyot kısa devre olunca giriş emniyet direnci açılır; zener kısa devre olunca besleme direnci kararır. (2) **Bozulan direnç başka bir parçayı bozdu**: Geri besleme bölücüsündeki direnç açılırsa regülatör çıkışı yükselir ve arkadaki entegreleri yakar; kapı-kaynak arasındaki çekme (pull-down) direnci açılırsa MOSFET yarı iletimde kalıp ısınır; kalkış direnci yükselirse PWM entegresi sürekli yeniden başlar (hıçkırık, "tık tık" sesi).' },
        { box: 'warn', title: 'Değeri kaçmış geri besleme direnci', text: 'Bir regülatörün ya da anahtarlamalı güç kaynağının geri besleme direnci (gerilim bölücüdeki üst ya da alt direnç) açılırsa çıkış gerilimi kontrolsüz biçimde yükselebilir. Bu durumda yalnız direnci değiştirmek yetmez; çıkıştaki kondansatörleri ve beslenen entegreleri de kontrol etmelisin.' },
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
              ['Dijital multimetre (Ω, süreklilik, diyot kipi)', 'Direnç değeri, açık devre (OL), kısa devre ölçümü', 'Prob uçları temiz, Ω kipinde önce uçları birleştir: 0,1–0,3 Ω okumalı'],
              ['LCR metre (isteğe bağlı)', 'Düşük değerli (mΩ) ve yüksek değerli (MΩ) dirençler', 'Shunt dirençlerde 4 telli (Kelvin) ölçüm daha doğrudur'],
              ['Havya (ısı ayarlı, 320–350 °C)', 'Bir ucu kaldırma, sökme, takma', 'Kalın uçlu büyük dirençlerde daha geniş uç'],
              ['Lehim pompası ve lehim fitili', 'Delikli (THT) direnç sökme', 'Fitile biraz flux sür'],
              ['Sıcak hava (hot air) veya iki havya / cımbız havya', 'SMD direnç sökme', '0603–1206 için 300–330 °C, düşük hava'],
              ['Flux, %99 izopropil alkol, fırça', 'Lehim kalitesi, kartı yanık isinden temizleme', 'Yanık karbon iletken olabilir, mutlaka temizle'],
              ['Büyüteç / mikroskop, iyi ışık', 'Çatlak, renk halkası, SMD kod okuma', ''],
              ['Ayarlı güç kaynağı (akım sınırlı) ya da seri lamba', 'Tamirden sonra ilk enerji', 'Şebeke kartlarında seri lamba'],
              ['Yedek dirençler (E24 seti, 1 %)', 'Değiştirme', 'Metal film, uygun güç ve gerilim sınıfı'],
            ],
          },
        },
        { h: 'Güvenlik adımları' },
        {
          steps: [
            'Cihazın fişini çek, pilli cihazda bataryayı ayır. "Kapalı" anahtar yetmez.',
            'Şebeke ile çalışan kartta bulk kondansatörü (≈ 325 V DC) ölç ve gerekiyorsa uygun bir boşaltma direnciyle (ör. 2–10 kΩ, 5 W) boşalt. Tornavida ile kısa devre ederek boşaltma; ark çıkar, uçlar erir, kondansatör zarar görür.',
            'Direnç ölçümünü **her zaman enerjisiz** devrede yap. Ω kipinde gerilim altında ölçüm hem yanlış sonuç verir hem multimetrenin sigortasını/koruma devresini zorlar.',
            'Yanık parçanın isi ve kömürü iletkendir; ölçümden önce alkol ve fırçayla temizle. Kart kömürleşmişse kömürleşen kısım kazınıp çıkarılmalıdır, yoksa yeni parçanın yanından akım kaçar.',
            'Lehim dumanını solumamak için duman emici ya da iyi havalandırma kullan; flux dumanı tahriş edicidir.',
            'Kartta MOSFET, entegre gibi ESD hassas parçalar varsa topraklı bileklik ve ESD mat kullan.',
          ],
        },
        { box: 'warn', title: 'Yanmış direncin yerine "kalın tel" koyma', text: 'Emniyet direnci ya da akım sınırlama direnci yanınca yerine tel köprüsü atmak, kısa devreyi doğrudan şebekeye bağlamak demektir: bir sonraki denemede köprü diyot, yol ve hatta prizdeki sigorta gider, kart yanar. O direnç bir korumadır; tel ile köprülenmez.' },
      ],
    },

    // ============================================================ 4
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: 'Teşhis iki soruya cevap arar: (1) Bu direnç bozuk mu, değeri ne olmalı? (2) Bozuksa onu ne bozdu? Ölçüme başlamadan multimetreyi doğru kipe al: Ω kipinde kademeyi otomatik bırak ya da beklenen değerin bir üst kademesine ayarla. Probları birbirine değdirip sıfır okumasını (tipik 0,1–0,3 Ω) not et; düşük değerli dirençlerde bunu sonuçtan çıkaracaksın.' },
        { h: 'Ölçüm sırası' },
        {
          steps: [
            '**Görsel**: Yanık, çatlak, kabarma, kartta kararma. Kararan direncin değerini **daha sökmeden** bulmaya çalış (aşağıda renk kodu okunamıyorsa ne yapılır başlığı).',
            '**Devre içinde ölçüm (ilk tarama)**: Kart enerjisiz. Kırmızı ve siyah probu direncin iki ucuna koy. Okunan değer etiket değerine yakın ya da **ondan küçükse** direnç büyük olasılıkla sağlamdır (paralel yollar okumayı düşürür, yükseltmez). Etiket değerinden **büyük** ya da OL okuyorsan direnç ya açılmış ya da değeri kaçmıştır.',
            '**Probları ters çevir**: Okuma değişiyorsa paralelde bir yarı iletken (diyot, transistör eklemi) vardır; ölçüm devre içinde güvenilir değildir.',
            '**Bir ucu kaldır**: Şüpheli direncin bir bacağını havya ile ısıtıp kaldır (SMD’de bir ucu sök). Şimdi yalnız direnci ölçüyorsun; tolerans içinde mi?',
            '**Kök neden**: Direnç yanmışsa üstünden akım çeken yükü ölç: transistör/MOSFET diyot kipinde, kondansatör kısa devre mi, LED dizisi, zener, entegrenin besleme pini toprağa kaç Ω?',
          ],
        },
        {
          fig: svg(
            [
              line([[40, 70], [120, 70]]),
              res(120, 70, 'R5', '10 kΩ'),
              line([[180, 70], [300, 70]]),
              line([[100, 70], [100, 150], [150, 150]]),
              res(150, 150, 'R6', '4,7 kΩ'),
              line([[210, 150], [260, 150], [260, 70]]),
              `<circle class="sk-d" cx="100" cy="70" r="2.6"/><circle class="sk-d" cx="260" cy="70" r="2.6"/>`,
              probe(120, 70, true, 'kırmızı'),
              probe(180, 70, false, 'siyah'),
              box(330, 40, 160, 70),
              text(410, 62, 'Multimetre (Ω)'),
              small(410, 82, `okunan: ${fmt(ex2.meas / 1000, 2)} kΩ`),
              small(410, 98, '10 kΩ değil!'),
              small(180, 185, 'R6 kart üzerinden R5’e paralel: akım iki yoldan geçer', 'middle'),
            ].join(''),
            500,
            200,
          ),
          caption: 'Devre içinde ölçüm: probların arasında başka bir yol (burada R6) varsa multimetre ikisinin paralel eşdeğerini okur. Okuma her zaman gerçek değerden küçük ya da eşit çıkar.',
        },
        {
          table: {
            head: ['Okuma (devre dışında)', 'Anlamı', 'Karar'],
            rows: [
              ['Etiket değeri ± tolerans (ör. 10 kΩ için 9,9–10,1 kΩ, %1)', 'Sağlam', 'Kök nedeni başka yerde ara'],
              ['Etiketin %5–20 üstü', 'Değeri kaçmaya başlamış (özellikle yüksek gerilimli, yüksek değerli dirençte)', 'Değiştir; kritik konumdaysa (kalkış, geri besleme) mutlaka'],
              ['Etiketin 2 katı ve üstü', 'Film bozulmuş', 'Değiştir'],
              ['OL (sonsuz)', 'Açık devre', 'Değiştir, arkasındaki kısa devreyi bul'],
              ['Etiketten çok düşük (ör. 10 kΩ yerine 200 Ω)', 'Nadir; çoğunlukla karbonlaşma ya da kart üzerinden kaçak', 'Kartı temizle, yeniden ölç'],
              ['Okuma her dokunuşta değişiyor', 'Çatlak direnç ya da çatlak lehim', 'Büyüteçle bak, değiştir/yeniden lehimle'],
            ],
          },
        },
        { h: 'Renk kodu yanmışsa değeri nasıl bulursun?' },
        { p: 'Yanık direncin renk halkaları çoğu zaman okunamaz; hepsi kahverengi-siyah görünür. Doğru değeri bulmadan yenisini takamazsın. Sırayla şu yolları dene:' },
        {
          list: [
            '**Şema ve servis kılavuzu**: Kart üstündeki konum kodu (R5, R102) ile şemada değeri bul. Aynı kart koduyla internette çoğu zaman şema ya da kart fotoğrafı bulunur.',
            '**İkiz devre**: Kartta aynı devre birden fazla kez vardır (stereo amfide sol/sağ kanal, çok kanallı LED sürücüde her kanal, 3 fazlı motor sürücüde her faz). Sağlam ikizin direncini oku ya da ölç.',
            '**Kalan halkalar**: Halkaların bir kısmı hâlâ okunabilir. Direnci kazımadan, iyi ışıkta ve büyüteçle iç tarafa (kartın altında kalan yüzü) bak; orası daha az yanmıştır. Çarpan halkası okunursa değerin büyüklüğü belli olur.',
            '**İçini kazıma**: Karbon film dirençlerde dış boyayı hafifçe kazıyıp sarmal yolu görmek bazen mümkündür ama değeri vermez; yalnızca kopuk yerin konumunu gösterir.',
            '**Devreden hesap**: Direncin görevi belliyse (LED akımı, zener besleme, transistör bazı, bölücü) değeri hesaplanabilir. Aşağıdaki çözümlü örnek buna bakıyor.',
            '**Aynı model başka cihaz** ya da aynı üreticinin benzer kartı.',
          ],
        },
        {
          table: {
            head: ['Renk', 'Rakam', 'Çarpan', 'Tolerans'],
            rows: [
              ['Siyah', '0', '×1', '–'],
              ['Kahverengi', '1', '×10', '%1'],
              ['Kırmızı', '2', '×100', '%2'],
              ['Turuncu', '3', '×1 k', '–'],
              ['Sarı', '4', '×10 k', '–'],
              ['Yeşil', '5', '×100 k', '%0,5'],
              ['Mavi', '6', '×1 M', '%0,25'],
              ['Mor', '7', '×10 M', '%0,1'],
              ['Gri', '8', '–', '%0,05'],
              ['Beyaz', '9', '–', '–'],
              ['Altın', '–', '×0,1', '%5'],
              ['Gümüş', '–', '×0,01', '%10'],
            ],
          },
        },
        { p: '4 halkalı dirençte ilk iki halka rakam, üçüncü çarpan, dördüncü toleranstır (sarı-mor-kırmızı-altın = 47 × 100 = 4,7 kΩ, %5). 5 halkalı (%1 metal film) dirençte ilk üç halka rakam, dördüncü çarpan, beşinci toleranstır (kahverengi-siyah-siyah-kırmızı-kahverengi = 100 × 100 = 10 kΩ, %1). Hangi uçtan başlayacağını bilmiyorsan: tolerans halkası (altın, gümüş, kahverengi) genelde biraz ayrık durur; ayrıca okuduğun değer E24/E96 serisinde yoksa ters okuyorsundur.' },
        { h: 'SMD direnç kodları' },
        {
          table: {
            head: ['Kod', 'Kural', 'Değer'],
            rows: [
              ['103', '3 rakam: 10 × 10³ (E24, %5)', '10 kΩ'],
              ['4R7', 'R ondalık virgül', '4,7 Ω'],
              ['R10', 'R başta: 0,10', '0,1 Ω (akım algılama)'],
              ['1002', '4 rakam: 100 × 10² (%1)', '10 kΩ'],
              ['01C', 'E96 (EIA-96): 01 = 100, C = ×100', '10,0 kΩ'],
              ['68X', 'E96: 68 = 499, X = ×0,1', '49,9 Ω'],
              ['30B', 'E96: 30 = 200, B = ×10', '2,00 kΩ'],
              ['000 / 0', 'Sıfır ohm köprü', '≈ 0 Ω'],
            ],
          },
        },
        { box: 'note', title: 'E96 harf çarpanları', text: 'EIA-96 kodunda iki rakam E96 serisindeki sıra numarasıdır (01 = 100, 02 = 102, 03 = 105 ... 96 = 976), harf çarpandır: Y veya R = ×0,01, X veya S = ×0,1, A = ×1, B = ×10, C = ×100, D = ×1 k, E = ×10 k, F = ×100 k. "103" yazan bir SMD’yi E96 sanma; üç rakamlı kod E24 içindir.' },
        { h: 'Kalkış direnci: sağlam görünen ama değeri kaçmış direnç' },
        { p: `Anahtarlamalı güç kaynağında PWM entegresi (ör. UC384x ailesi) ilk anda kendi sargısından beslenemez; bulk kondansatördeki ≈ ${st.Vbus} V’tan yüksek değerli bir direnç zinciriyle VCC kondansatörünü yavaşça doldurur. Örnek: ${st.R / 1000} kΩ kalkış direnci ve VCC ≈ ${st.Vcc} V için akım ≈ ${fmt(st.I * 1000, 2)} mA, direncin harcadığı güç ≈ ${fmt(st.P, 2)} W. Bu direnç yıllar içinde ${fmt(st.Rdrift / 1e6, 1)} MΩ’a çıkarsa akım ≈ ${fmt(st.Id * 1000, 2)} mA’e düşer. Entegre başlamak için ≈ ${fmt(st.Ineed * 1000, 1)} mA istiyorsa direnç en çok ≈ ${fmt(st.Rmax / 1000, 0)} kΩ olabilir; artık cihaz ya hiç açılmaz ya da çok geç açılır.` },
        {
          fig: svg(
            [
              line([[60, 60], [60, 100]]),
              `<path class="sk-s" d="M48 100 H72 M48 112 Q60 106 72 112"/>`,
              small(78, 100, '+', 'start'),
              line([[60, 109], [60, 170]]),
              small(50, 128, 'bulk', 'end'),
              small(50, 142, '≈325 V', 'end'),
              line([[60, 60], [90, 60]]),
              res(90, 60, 'R1', ''),
              res(150, 60, 'R2', ''),
              res(210, 60, 'R3', ''),
              small(180, 92, `3 × ${chain.R / 1000} kΩ (zincir)`),
              line([[270, 60], [386, 60]]),
              `<circle class="sk-d" cx="320" cy="60" r="2.6"/>`,
              line([[320, 60], [320, 110]]),
              `<path class="sk-s" d="M306 110 H334 M306 118 H334"/>`,
              line([[320, 118], [320, 170]]),
              small(300, 112, 'VCC kond.', 'end'),
              small(300, 126, '47 µF', 'end'),
              ic(400, 40, 90, 60, 'PWM', ['VCC', 'GND'], []),
              line([[386, 80], [370, 80], [370, 170]]),
              line([[60, 170], [370, 170]]),
              `<circle class="sk-d" cx="320" cy="170" r="2.6"/>`,
              gnd(210, 170),
              tick(235, 32, 285, 32),
              small(228, 36, `≈ ${fmt(st.I * 1000, 2)} mA`, 'end'),
            ].join(''),
            500,
            200,
          ),
          caption: 'Kalkış devresi: bulk kondansatörden PWM entegresinin VCC kondansatörüne giden yüksek değerli direnç zinciri. Zincirin bir halkası değer kaçırırsa entegre başlayamaz.',
        },
        { p: `Neden tek direnç yerine zincir? Tek bir 1206 SMD direncin çalışma gerilimi ≈ 200 V’tur; ${st.Vbus} V’u tek başına taşıyamaz. Üç dirence bölünce her biri ≈ ${fmt(chain.Vper, 0)} V ve ≈ ${fmt(chain.Pper * 1000, 0)} mW ile çalışır. Bu dirençleri ölçerken **her birini ayrı ayrı** ölç; biri yükselmişse hepsini değiştirmek iyi bir alışkanlıktır, çünkü aynı stresi yaşamışlardır.` },
        { h: 'Karar ağacı' },
        {
          fig: svg(
            [
              box(150, 10, 200, 30), text(250, 30, 'Direnç şüpheli'),
              tick(250, 40, 250, 58),
              box(130, 58, 240, 30), text(250, 78, 'Devre içinde ölç (enerjisiz)'),
              tick(200, 88, 110, 112), tick(300, 88, 390, 112),
              box(10, 112, 200, 40), small(110, 128, 'etiket değerine yakın'), small(110, 142, 'ya da küçük'),
              box(290, 112, 200, 40), small(390, 128, 'etiketten büyük'), small(390, 142, 'ya da OL'),
              tick(110, 152, 110, 172), tick(390, 152, 390, 172),
              box(10, 172, 200, 40), small(110, 188, 'büyük olasılıkla sağlam;'), small(110, 202, 'şüphe sürerse bir ucu kaldır'),
              box(290, 172, 200, 40), small(390, 188, 'bir ucu kaldır, yeniden ölç'), small(390, 202, 'bozuksa değiştir'),
              tick(390, 212, 390, 232),
              box(240, 232, 250, 40), small(365, 248, 'KÖK NEDEN: yükü ölç (MOSFET, kond.,'), small(365, 262, 'zener, LED, entegre besleme pini)'),
            ].join(''),
            500,
            280,
          ),
          caption: 'Direnç teşhisinde karar ağacı. Devre içi okuma gerçek değerden yalnız küçük çıkabilir; büyük çıkıyorsa direnç kesin şüphelidir.',
        },
        {
          example: {
            title: 'Devre içi okuma nasıl yorumlanır?',
            q: `Kartta R5 = 10 kΩ (kahverengi-siyah-siyah-kırmızı-kahverengi). Devre içinde ${fmt(ex2.meas / 1000, 2)} kΩ ölçtün. Direnç bozuk mu?`,
            given: ['Etiket: 10 kΩ, %1', `Devre içi okuma: ${fmt(ex2.meas / 1000, 2)} kΩ`, 'Şemada R5’in uçları arasında R6 = 4,7 kΩ üzerinden ikinci bir yol var'],
            steps: [
              'Okuma etiket değerinden küçük; bu tek başına bozukluk göstermez, çünkü paralel yollar okumayı düşürür.',
              `Paralel eşdeğeri hesapla: R5 ∥ R6 = (10 × 4,7) / (10 + 4,7) = ${fmt(ex2.meas / 1000, 2)} kΩ.`,
              'Hesap okumayla aynı: R5 ve R6 büyük olasılıkla sağlam. Emin olmak için R5’in bir ucunu kaldırıp ölçersen 10,0 kΩ civarı okumalısın.',
            ],
            result: 'R5 sağlam; okunan düşük değer kart üzerindeki paralel yoldan geliyor. Arızayı başka yerde ara.',
          },
        },
      ],
    },

    // ============================================================ 5
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: 'Önce kök nedeni temizle' },
        { p: 'Direnci değiştirmeden önce, onu yakan parçayı bul ve değiştir. Yanık direncin arkasındaki yükü (aynı akım yolundaki her şeyi) ölç: MOSFET’i diyot kipinde (bkz. **Kısa devre MOSFET, transistör ve köprü diyot**), kondansatörü kısa devre için, zener’i iki yönde, LED’i diyot kipinde, entegrenin besleme pinini toprağa göre Ω kipinde. Emniyet direnci açılmışsa köprü diyot, bulk kondansatör ve anahtarlama MOSFET’i kontrol edilmeden yeni direnç takılmaz.' },
        { h: 'Sökme' },
        {
          steps: [
            '**Delikli (THT) direnç**: Kartın lehim tarafında, ucu 330–350 °C’ye ayarlı havya ile eklemi ısıt, biraz taze lehim ve flux ekle (eski lehim daha kolay erir), lehim pompasıyla çek. Bacak delikte serbest kalınca direnci cımbızla çıkar. Bacakları kıvrılmışsa önce düzelt.',
            '**Yanık ve kırılgan gövde**: Direnç tutunca ufalanıyorsa bacakları gövdeye yakın yerden yan keski ile kes, sonra her bacağı ayrı ayrı havya ile çıkar. Böylece pedi zorlamazsın.',
            '**SMD direnç**: İki ucu aynı anda ısıtmak için cımbız havya, iki havya ya da sıcak hava kullan. Sıcak havada 300–330 °C, düşük hava debisi, ağız parçadan 1–2 cm yukarıda, dairesel hareket. Komşu küçük parçaları uçurmamak için etrafı kaptan bant ya da alüminyum folyo ile koru.',
            '**Pedleri temizle**: Lehim fitili ve flux ile pedleri düzle. Fitili pede bastırma, kaydır; ped kalkabilir (bkz. **Kopmuş yol ve kalkmış ped**).',
            '**Kartı temizle**: Yanık is ve kömürleşmiş reçineyi izopropil alkol ve fırçayla temizle. Kart koyu kahverengi/siyah ve yumuşamışsa o bölge iletkendir: bir kalemtıraş ucu ya da küçük frezeyle kömürleşen katmanı kazı, temizle, ölç (iki ped arası en az birkaç MΩ olmalı).',
          ],
        },
        { h: 'Doğru yedek parça seçimi' },
        { p: 'Yedek direnç yalnız değeriyle değil, beş özelliğiyle seçilir: **değer, tolerans, güç, çalışma gerilimi, tip/paket**. Bunlardan biri yanlışsa tamir kısa sürede geri gelir.' },
        {
          table: {
            head: ['Tip', 'Nerede kullanılır', 'Dikkat'],
            rows: [
              ['Karbon film (THT)', 'Genel amaçlı, %5', 'Yüksek gerilimde zamanla kayar; kalkış direnci için metal film/HV seç'],
              ['Metal film (THT, %1)', 'Geri besleme, bölücü, hassas devre', 'Varsayılan yedek tercihi; daha kararlı'],
              ['Metal oksit (MOF)', 'Güç (1–3 W), darbeye dayanıklı yerler', 'Sıcak çalışır; karttan 2–3 mm yukarıda monte et'],
              ['Telli (wirewound) / seramik taş', 'Yüksek güç (5–10 W), ani akım sınırlama', 'Endüktiftir; yüksek frekans devresine koyma'],
              ['Emniyet (fusible) direnç', 'Şebeke girişi, besleme hatları', 'Aynı tip takılmalı: aşırı akımda alev almadan açılır'],
              ['Akım algılama (shunt), düşük değer', 'MOSFET kaynağı, BMS, motor sürücü', 'Değer birebir aynı olmalı; düşük endüktanslı tip'],
              ['SMD 0402 / 0603 / 0805 / 1206 / 2512', 'Sırasıyla ≈ 1/16, 1/10, 1/8, 1/4, 1 W', 'Gerilim sınırları: ≈ 50, 75, 150, 200, 200 V'],
            ],
          },
        },
        {
          list: [
            '**Değer**: Etiket ya da şemadaki değerin aynısı. E24’te yoksa (ör. 49,9 kΩ E96 değeridir) aynı E96 değeri bul; geri besleme bölücüsünde "yakın bir değer" çıkış gerilimini değiştirir.',
            '**Güç**: Orijinal güç kadar ya da bir üstü. Orijinal direnç ısıdan kararmışsa (arkada kısa devre yoksa) bir üst güç sınıfı seç ve hesapla doğrula: aşağıdaki hesap aracı ile P’yi bul, en az 2 kat pay bırak.',
            '**Çalışma gerilimi**: Şebeke ya da bulk hattında duran yüksek değerli dirençte gerilim sınıfına bak. Gerekirse zinciri koru (aynı sayıda direnç).',
            '**Emniyet direnci**: Yerine normal direnç ya da daha büyük güçlü direnç takma; normal direnç kısa devrede açılmak yerine kızarıp kartı yakabilir, büyük güçlü direnç ise sigorta görevini yapmaz. Gövdede genelde "F", "FR" ya da kesik çizgili bir sembol vardır; şemada sigorta+direnç sembolü kullanılır.',
            '**Sıcaklık katsayısı (TCR)**: Hassas ölçüm ve geri besleme devrelerinde ±50–100 ppm/°C metal film tercih et.',
          ],
        },
        { h: 'Takma ve lehim kalitesi' },
        {
          steps: [
            'THT dirençte bacakları gövdeden en az 2 mm uzaktan, yumuşak bir kavisle bük (gövde-bacak birleşimini zorlama).',
            '1 W ve üstü dirençleri karttan 2–5 mm yukarıda monte et; karta yapışık sıcak direnç kartı kahverengileştirir, zamanla yolu yakar.',
            'Renk halkalarının okunacağı yönde tak (hep aynı yön): bir sonraki tamirciye kolaylık.',
            'Lehimde 2–3 saniye ısıt, lehimi pede ve bacağa birlikte ver; parlak, içbükey (konkav) bir koni oluşmalı. Mat, top gibi duran ya da bacak çevresinde halka çatlağı olan eklem soğuk lehimdir.',
            'SMD dirençte önce bir pede az lehim koy, parçayı cımbızla tutup o pedi erit, sonra diğer ucu lehimle, en son ilk ucu tazele.',
            'Flux artıklarını alkolle temizle; yüksek empedanslı (MΩ) devrelerde flux artığı kaçak yolu olur.',
          ],
        },
        {
          calc: {
            title: 'Direnç gücü ve güç sınıfı seçimi',
            inputs: [
              { k: 'mode', label: 'Bilinen büyüklük', v: 'v', options: [['v', 'Direnç uçlarındaki gerilim (V)'], ['i', 'Dirençten geçen akım (mA)']] },
              { k: 'x', label: 'Gerilim (V) ya da akım (mA)', v: 10, unit: '' },
              { k: 'r', label: 'Direnç', v: 510, unit: 'Ω' },
              { k: 't', label: 'Ortam sıcaklığı', v: 50, unit: '°C' },
            ],
            out: (v) => {
              const r = Number(v.r);
              const x = Number(v.x);
              const t = Number(v.t);
              if (!(r > 0) || !(x >= 0) || !Number.isFinite(t)) return 'Direnç 0’dan büyük, gerilim/akım 0 ya da pozitif olmalı.';
              const p = v.mode === 'i' ? (x / 1000) ** 2 * r : (x * x) / r;
              const derate = t <= 70 ? 1 : t >= 155 ? 0 : (155 - t) / 85;
              if (derate <= 0) return `P ≈ ${fmt(p, 3)} W. ${fmt(t, 0)} °C ortamda film direnç güç taşıyamaz; daha serin bir yer ya da özel yüksek sıcaklık tipi gerekir.`;
              const need = (2 * p) / derate;
              const pick = stdPowers.find((s) => s >= need);
              return `Harcanan güç P ≈ ${fmt(p, 3)} W. ${fmt(t, 0)} °C ortamda izin verilen güç anma değerinin %${Math.round(derate * 100)}’i. 2 kat pay ile en az ${fmt(need, 2)} W anma gücü gerekir → ${pick ? `${wName(pick)} W direnç seç.` : '5 W’ı aşıyor: soğutuculu güç direnci ya da devre değişikliği düşün.'}`;
            },
          },
        },
        {
          example: {
            title: 'Yanmış LED akım direncinin yerine ne takılır?',
            q: `${ex1.V} V ile beslenen bir gösterge LED’inin (≈ ${fmt(ex1.Vf, 1)} V, ${ex1.I * 1000} mA) seri direnci kararmış, renkleri okunamıyor. Hangi değeri ve gücü seçersin?`,
            given: [`Besleme ${ex1.V} V`, `LED ileri gerilimi ≈ ${fmt(ex1.Vf, 1)} V`, `İstenen akım ${ex1.I * 1000} mA`],
            steps: [
              `R = (U − U_LED) / I = (${ex1.V} − ${fmt(ex1.Vf, 1)}) / ${fmt(ex1.I, 3)} = ${fmt(ex1.R, 0)} Ω.`,
              `E24 serisinde bir üst değer: ${fmt(ex1.Rs, 0)} Ω. Akım ≈ ${fmt(ex1.Ir * 1000, 1)} mA olur.`,
              `Güç: P = I² · R = ${fmt(ex1.Ir, 4)}² × ${fmt(ex1.Rs, 0)} ≈ ${fmt(ex1.P, 3)} W.`,
              `2 kat pay ile ≈ ${fmt(2 * ex1.P, 2)} W gerekir → ${wName(ex1.Pr)} W direnç. Orijinal ¼ W ise kararması normal: sınırda çalışıyordu.`,
              'Önce LED’i diyot kipinde ölç (kırmızı anot, siyah katot: yanmalı ya da 1,6–2,2 V göstermeli). Kısa devre LED direnci yine yakar.',
            ],
            result: `${fmt(ex1.Rs, 0)} Ω, ${wName(ex1.Pr)} W metal film direnç; karttan birkaç mm yukarıda monte et.`,
          },
        },
        {
          example: {
            title: 'Emniyet direnci neden açıldı?',
            q: `Bir adaptörün girişindeki ${fr.R} Ω emniyet direnci açık. Köprü diyot kısa devre ise ilk anda ne kadar akım geçmeye çalışır?`,
            given: [`Emniyet direnci ${fr.R} Ω`, `Şebeke tepe gerilimi ≈ ${fr.Vpk} V`, 'Köprü diyot kısa devre (diyot kipinde iki yönde 0,0x V ve bip)'],
            steps: [
              `Kısa devrede akımı yalnız emniyet direnci sınırlar: I ≈ ${fr.Vpk} / ${fr.R} ≈ ${fmt(fr.Ipk, 1)} A tepe.`,
              `Direnç bu sırada ≈ ${fmt(fr.Ipk ** 2 * fr.R / 1000, 1)} kW tepe güç görür; tasarım gereği hızla açılarak devreyi keser. Görevini yapmıştır.`,
              'Yalnız direnci değiştirirsen ilk takışta yine açılır. Önce köprüyü, bulk kondansatörü ve MOSFET’i kontrol et, kısa devre olanı değiştir.',
            ],
            result: 'Emniyet direnci kök neden değil, sonuçtur. Kısa devre parçayı bul, sonra aynı tip emniyet direncini tak.',
          },
        },
      ],
    },

    // ============================================================ 6
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { p: 'Yeni direnci taktın, kök nedeni değiştirdin. Şimdi cihazı doğrudan prize ya da tam akımlı beslemeye takma. İlk enerji **sınırlı** verilir; böylece bir şey hâlâ kısa devreyse yeni parçalar yanmaz.' },
        {
          steps: [
            '**Enerji vermeden son ölçüm**: Yeni direnci devrede ölç (paralel yolları hesaba katarak). Besleme hattının toprağa direncini ölç: birkaç Ω ise hâlâ kısa devre var.',
            '**Düşük gerilimli kart**: Ayarlı güç kaynağını anma gerilimine, akım sınırını beklenen akımın biraz üstüne (ör. 100–200 mA) ayarla. Kaynak hemen akım sınırına (CC) giriyorsa kapat ve aramaya devam et.',
            '**Şebeke kartı**: 40–60 W akkor ampullü **seri lamba** ile tak. Ampul bir an parlayıp sönükleşmeli (bulk kondansatör dolarken). Sürekli tam parlak yanıyorsa kısa devre sürüyor: hemen çek.',
            '**Gerilimleri ölç**: Direncin iki ucundaki gerilimi ölç ve hesapla karşılaştır. Ör. LED direncinde U_R ≈ besleme − LED gerilimi; akım = U_R / R.',
            '**Kalkış direnci değiştirdiysen**: VCC kondansatöründe gerilimin yükselip entegrenin başladığı eşiğe (UC3842 için ≈ 16 V) ulaştığını, sonra yardımcı sargıdan beslenip ≈ 12–15 V civarında kaldığını gör. VCC 10–16 V arasında sürekli inip çıkıyorsa (testere dişi) entegre başlıyor ama yardımcı sargıdan beslenemiyor: yardımcı sargı diyotu ve direncini kontrol et.',
            '**Yük altında deneme**: Cihazı normal yüküyle 15–30 dakika çalıştır.',
            '**Isınma kontrolü**: Direncin sıcaklığını termometre, termal kamera ya da dikkatlice parmak ucu ile (yalnız düşük gerilimli devrede!) kontrol et. Gövde 70–90 °C’yi aşmamalı; ¼ W direnç elle tutulamayacak kadar sıcaksa (> 60 °C hissi) gücü ya da devreyi yeniden değerlendir.',
          ],
        },
        {
          table: {
            head: ['Ne ölçülür', 'Nasıl', 'Beklenen'],
            rows: [
              ['Direnç değeri (devre dışında)', 'Ω kipi, prob sıfırı düşülerek', 'Etiket ± tolerans'],
              ['Direnç uçlarındaki gerilim (çalışırken)', 'DC V kipi, problar direncin iki ucunda', 'Hesaplanan U = I · R civarında'],
              ['Direncin harcadığı güç', 'P = U² / R', 'Anma gücünün yarısından az'],
              ['Gövde sıcaklığı (30 dk sonra)', 'Termal kamera / temas termometresi', '< 70–90 °C; kart kahverengileşmemeli'],
              ['Besleme hattı', 'DC V, toprağa göre', 'Anma değeri (ör. 5,0 V ± %5)'],
            ],
          },
        },
        { box: 'tip', title: 'Termal kamera yoksa', text: 'Kartı 10–15 dakika çalıştırıp enerjiyi kes, kondansatörleri boşalt, sonra parmak sırtıyla dirençlerin yakınındaki kart bölgesine yaklaş. Bir diğer pratik yöntem: üstüne bir damla izopropil alkol damlatmak; en çabuk buharlaşan yer en sıcak noktadır. Şebeke kartında bunu yalnız enerji kesilip bulk boşaltıldıktan sonra yap.' },
      ],
    },

    // ============================================================ 7
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Devre içinde ölçüp "bozuk" demek', text: 'Devre içi ölçüm paralel yollar yüzünden genelde düşük çıkar. Düşük okuma yüzünden sağlam direnci söken çok olur. Kural: okuma etiketten büyükse şüphelen, küçükse önce paralel yolu düşün; emin olmak için bir ucu kaldır.' },
        { box: 'mistake', title: 'Yalnız yanık direnci değiştirmek', text: 'Direnç sigorta gibi davranmıştır. Arkasındaki kısa devre (MOSFET, köprü, kondansatör, LED, zener) bulunmadan takılan yeni direnç birkaç saniyede yine yanar; bazen bu kez yanına başka parçaları da alır.' },
        { box: 'mistake', title: 'Emniyet direncinin yerine normal ya da daha güçlü direnç', text: 'Emniyet direnci aşırı akımda kontrollü biçimde açılır. Yerine 5 W seramik direnç takmak, sigortayı büyük sigortayla değiştirmek gibidir: bir sonraki kısa devrede direnç dayanır, kart yanar. Aynı değer, aynı güç, aynı tip (fusible) takılır.' },
        { box: 'mistake', title: 'Renk kodunu ters okumak', text: 'Kahverengi-siyah-turuncu (10 kΩ) direnci ters okursan turuncu-siyah-kahverengi = 300 Ω gibi saçma bir değer çıkar. Okuduğun değerin E serisinde olup olmadığını kontrol et ve takmadan önce yeni direnci mutlaka multimetreyle ölç.' },
        { box: 'mistake', title: 'Geri besleme direncine "yakın" değer takmak', text: 'Ayarlı regülatörün ya da güç kaynağının bölücüsünde 4,99 kΩ yerine 4,7 kΩ takmak çıkış gerilimini yüzde birkaç değiştirir; 3,3 V hattında bu bir entegrenin sınırını aşmak demek olabilir. Bölücüde değeri birebir aynı (E96, %1) seç.' },
        { h: 'Tamir mi, değişim mi?' },
        { p: 'Direnç en ucuz parçalardan biridir; tek başına direnç arızası neredeyse her zaman tamire değer. Ekonomik kararı belirleyen, direnci yakan arkadaki parçadır. Kalkış direnci yükselmiş bir adaptör birkaç kuruşluk parçayla yıllarca daha çalışır. Buna karşılık kart geniş bir alanda kömürleşmiş, katlar arası yol yanmışsa (çok katlı kartta iç katman), ya da direnç yanarken bir entegreyi de yakmışsa ve o entegre bulunamıyorsa, kartı ya da cihazı değiştirmek daha doğru olabilir. Ucuz bir adaptörde kart yanığı büyükse yeni adaptör daha güvenlidir: yanık kart yalıtım mesafelerini (primer-sekonder arası) bozmuş olabilir.' },
        { h: 'Bakım ve önleme önerileri' },
        {
          list: [
            'Sıcak çalışan dirençleri (kart kahverengileşmiş) tamir sırasında bir üst güç sınıfıyla ve karttan yukarıda monte ederek değiştir.',
            'Yüksek gerilimli kalkış/boşaltma dirençlerinde yüksek gerilim sınıfı (VR tipi, 1206 yerine 2010/2512 ya da THT metal film) kullan.',
            'Cihazın havalandırma deliklerini açık tut; toz katmanı iç sıcaklığı yükseltir (bkz. **Aşırı ısınma: toz, kurumuş termal macun, fan**).',
            'Nemli ortamda çalışan kartlarda (banyo fanı, dış mekân LED sürücüsü) konformal kaplama (koruyucu vernik) kullanılabilir.',
            'Aynı stresi gören eş dirençleri (kalkış zinciri, paralel shunt dirençleri) birlikte değiştir.',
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
            'Direnç arızası iki biçimde gelir: gözle görülen yanık ya da dışarıdan sağlam görünen değer kayması/açık devre.',
            'Yanık direnç bir sonuçtur: önce onu yakan kısa devreyi (MOSFET, köprü, kondansatör, LED, zener) bul.',
            'Devre içi ölçüm paralel yollar yüzünden yalnız düşük çıkabilir; etiketten büyük okuma kesin şüphedir, emin olmak için bir ucu kaldır.',
            'Renk kodu okunmuyorsa şema, ikiz devre, kalan halkalar ve devreden hesap ile değeri bul; SMD’de E24 (103) ve E96 (01C) kodlarını karıştırma.',
            'Yüksek değerli, yüksek gerilim altındaki kalkış dirençleri zamanla yükselir; cihaz geç açılır ya da hiç açılmaz.',
            'Yedek direnç beş özellikle seçilir: değer, tolerans, güç (2 kat pay ve sıcaklık azaltması), çalışma gerilimi, tip/paket.',
            'Emniyet direncinin yerine yalnız aynı tip emniyet direnci takılır; tel köprüsü ya da daha güçlü direnç takılmaz.',
            'İlk enerji akım sınırlı besleme ya da seri lamba ile verilir; sonra gerilim, akım ve ısınma kontrol edilir.',
          ],
        },
        {
          check: [
            { q: '10 kΩ etiketli bir direnci devre içinde 6,8 kΩ, başka bir direnci 14 kΩ ölçtün. Hangisi kesin şüphelidir?', a: '14 kΩ okunan. Paralel yollar okumayı yalnız düşürebilir; etiketten büyük okuma direncin kendisinin değer kaçırdığını gösterir. 6,8 kΩ okuma paralel yoldan gelebilir.' },
            { q: 'Bir adaptör ancak fişe takıldıktan 10–20 saniye sonra açılıyor. Önce hangi direnci kontrol edersin ve neden?', a: 'Bulk kondansatörden PWM entegresinin VCC’sine giden kalkış direncini (zincirini). Değeri yükseldiği için VCC kondansatörü yavaş doluyor, entegre geç başlıyor.' },
            { q: '"4R7", "103" ve "01C" SMD kodları hangi değerlerdir?', a: '4R7 = 4,7 Ω; 103 = 10 × 10³ = 10 kΩ (E24); 01C = E96’da 100 × 100 = 10,0 kΩ.' },
            { q: 'Yanmış emniyet direncinin yerine neden 5 W seramik direnç takılmaz?', a: 'Emniyet direnci aşırı akımda sigorta gibi açılmak için tasarlanmıştır. Daha güçlü direnç kısa devrede açılmaz, akım akmaya devam eder ve kart, köprü ya da yol yanar.' },
            { q: '12 V’tan 20 mA LED süren 510 Ω direnç ne kadar güç harcar, kaç W seçersin?', a: `≈ ${fmt(ex1.P, 3)} W; 2 kat pay ile ${wName(ex1.Pr)} W direnç seçilir.` },
            { q: 'Bir regülatörün geri besleme bölücüsündeki üst direnç açılırsa ne olabilir?', a: 'Regülatör çıkışı kontrolsüz yükselebilir; arkadaki entegreler ve kondansatörler aşırı gerilimle zarar görebilir. Direnç değişince beslenen parçalar da kontrol edilmelidir.' },
            { q: 'Kart, yanık direncin altında koyu kahverengi ve yumuşak. Yeni direnci takmadan önce ne yaparsın?', a: 'Kömürleşmiş katmanı kazıyıp temizlersin, alkolle yıkarsın ve iki ped arasında kaçak olmadığını (MΩ düzeyi) ölçersin; yoksa yanık kart üzerinden akım kaçar.' },
          ],
        },
      ],
    },
  ],
};
