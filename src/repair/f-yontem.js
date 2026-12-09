// Tamir Atölyesi — Sistematik arıza bulma yöntemi
import { svg, text, small, box, tick, line, cap, ic, meter, gnd } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const V_MAINS = 230;
// Seri lamba
const L60 = 60;
const L100 = 100;
const R60 = V_MAINS ** 2 / L60;
const R100 = V_MAINS ** 2 / L100;
const I60 = V_MAINS / R60;
const I100 = V_MAINS / R100;
const COLD_RATIO = 12; // akkor telin soğuk/sıcak direnç oranı ≈ 10–15
const R100_COLD = R100 / COLD_RATIO;
// Yarıya bölme
const STAGES = 16;
const HALF_STEPS = Math.ceil(Math.log2(STAGES));
// Akım enjeksiyonu: 3,3 V hattı 0,6 Ω'a kısa
const R_RAIL = 0.6;
const I_INJ = 1.5;
const V_INJ = I_INJ * R_RAIL;
const P_INJ = V_INJ * I_INJ;
// Seri lamba ile 19 V adaptör: kart 25 W'lık yük; sağlam kart ampul sönük
const ADP_P = 65;
const ADP_IIN = ADP_P / 0.88 / V_MAINS / 0.6; // giriş akımı (PF ≈ 0,6)

// ---------------------------------------------------------------- şekiller
function figTree() {
  let s = '';
  const B = (x, y, w, t1, t2 = '', cls = '') =>
    `<rect class="sk-s${cls}" x="${x}" y="${y}" width="${w}" height="${t2 ? 34 : 24}" rx="5"/>` + text(x + w / 2, y + 16, t1) + (t2 ? small(x + w / 2, y + 28, t2) : '');
  s += B(150, 6, 220, 'Şikâyet + geçmiş', 'ne oldu, ne zaman, ne yapıldı?');
  s += tick(260, 40, 260, 54);
  s += B(150, 56, 220, 'Gözle / koku / ses', 'yanık, şişme, kırık, korozyon?');
  s += tick(370, 73, 408, 73) + small(389, 68, 'var');
  s += B(410, 56, 124, 'Hasarlı parça', 'kök nedeni ara!', ' hb-dash');
  s += tick(260, 90, 260, 104) + small(268, 100, 'yok', 'start');
  s += B(150, 106, 220, 'Enerjisiz Ω ölçümü', 'raylar GND’ye kısa mı?');
  s += tick(370, 123, 408, 123) + small(389, 118, 'kısa');
  s += B(410, 106, 124, 'Akım enjeksiyonu', 'ısınan parçayı bul', ' hb-dash');
  s += tick(260, 140, 260, 154) + small(268, 150, 'normal', 'start');
  s += B(150, 156, 220, 'İlk enerji: akım sınırlı', 'seri lamba / CC kaynak');
  s += tick(150, 173, 114, 173) + small(133, 168, 'aşırı');
  s += B(4, 156, 108, 'Akım çok yüksek', 'gücü kes, geri dön', ' hb-dash');
  s += tick(260, 190, 260, 204) + small(268, 200, 'normal', 'start');
  s += B(150, 206, 220, 'Rayları kaynaktan yüke', 'giriş → regülatör → çıkış');
  s += tick(370, 223, 408, 223) + small(389, 218, 'yanlış');
  s += B(410, 206, 124, 'Yarıya bölme', 'hangi blokta kayıp?', ' hb-dash');
  s += tick(260, 240, 260, 254) + small(268, 250, 'doğru', 'start');
  s += B(150, 256, 220, 'Sinyal izleme', 'saat, reset, enable, veri');
  s += tick(370, 273, 408, 273) + small(389, 268, 'yok');
  s += B(410, 256, 124, 'Kaynağında ara', 'kristal, sürücü, IC', ' hb-dash');
  s += tick(260, 290, 260, 304);
  s += B(150, 306, 220, 'Sağlam kartla karşılaştır', 'nokta nokta Ω, V, dalga');
  s += tick(260, 340, 260, 354);
  s += B(150, 356, 220, 'Onar → test → kaydet');
  return svg(s, 540, 388);
}

function figSeriesLamp() {
  let s = '';
  s += text(250, 16, 'Seri lamba (ampul ile deneme) bağlantısı');
  s += small(26, 64, 'L', 'end') + small(26, 164, 'N', 'end');
  s += `<path class="w-L1" d="M32 60 H150"/>`;
  s += `<path class="w-N" d="M32 160 H300"/>`;
  // lamba
  s += `<circle class="sk-s" cx="170" cy="60" r="18"/><path class="sk-s" d="M157 47 L183 73 M157 73 L183 47"/>`;
  s += small(170, 32, `${L60}–${L100} W akkor ampul`);
  s += `<path class="w-L1" d="M188 60 H300"/>`;
  s += box(300, 40, 156, 140, 'Test edilen');
  s += small(378, 72, 'cihaz / kart');
  s += small(378, 100, 'sağlam: ampul bir an');
  s += small(378, 112, 'parlar, sonra söner');
  s += small(378, 136, 'kısa devre: ampul');
  s += small(378, 148, 'sürekli tam parlak');
  s += small(236, 84, 'akımı sınırlar', 'middle');
  s += small(236, 96, `≤ ${fmt(I100 * 1000, 0)} mA (${L100} W)`, 'middle');
  s += box(40, 92, 120, 46, '', true) + small(100, 110, 'anahtar ile ampulü') + small(100, 124, 'köprüleyebilirsin');
  s += small(250, 200, 'Bu düzenek ayırma trafosunun yerini tutmaz: kart yine şebeke gerilimindedir.');
  return svg(s, 500, 210);
}

function figRails() {
  let s = '';
  const blocks = [
    ['DC jak', '12 V'],
    ['Sigorta', 'F 2 A'],
    ['Ters kutup', 'P-MOSFET'],
    ['Buck', '12 → 5 V'],
    ['LDO', '5 → 3,3 V'],
    ['MCU', 'yük'],
  ];
  blocks.forEach(([a, b], i) => {
    const x = 8 + i * 84;
    s += box(x, 40, 70, 40, a) + small(x + 35, 70, b);
    if (i) s += tick(x - 14, 60, x, 60);
    if (i) {
      s += `<circle class="sk-d" cx="${x - 7}" cy="60" r="2.6"/>` + small(x - 7, 100, `TP${i}`);
      s += `<path class="sk-s hb-dash" d="M${x - 7} 62 V90"/>`;
    }
  });
  // beklenen değerler
  const exp = ['12,0 V', '12,0 V', '11,9 V', '5,0 V', '3,3 V'];
  exp.forEach((v, i) => (s += small(8 + (i + 1) * 84 - 7, 114, v)));
  s += text(8, 140, 'Yarıya bölme:', 'start');
  s += small(8, 158, '1) ortadan ölç: TP3 (buck girişi) = 11,9 V → sorun sağda', 'start');
  s += small(8, 172, '2) sağ yarının ortası: TP4 (buck çıkışı) = 0 V → sorun buck bloğunda', 'start');
  s += small(8, 186, '3) buck’ın EN pini, bobini, diyotu, çıkış C’si: hedef bir bloğa indi', 'start');
  s += `<rect class="hb-zone" x="256" y="34" width="82" height="52" rx="6"/>`;
  return svg(s, 512, 198);
}

function figOhm() {
  let s = '';
  s += text(250, 16, 'Enerjisiz ölçüm: ray ile GND arası direnç');
  s += ic(330, 40, 110, 100, 'MCU', ['VCC', 'IO1', 'GND'], ['XTAL', 'RST', 'IO2']);
  s += line([[110, 65], [316, 65]]) + small(170, 58, '3,3 V rayı');
  s += line([[110, 115], [316, 115]]) + small(170, 108, 'GND');
  s += line([[240, 65], [240, 74]]) + `<g transform="rotate(90 240 94)">${cap(220, 94, '', '')}</g>` + line([[240, 114], [240, 115]]);
  s += small(252, 97, '10 µF', 'start');
  s += gnd(140, 115);
  s += `<path class="w-dcp" d="M50 77 V65 H110"/><path class="w-dcm" d="M50 103 V115 H110"/>`;
  s += `<circle class="sk-d" cx="110" cy="65" r="2.6"/><circle class="sk-d" cx="110" cy="115" r="2.6"/>`;
  s += meter(50, 90, 'Ω');
  s += small(14, 60, 'kırmızı', 'start') + small(14, 132, 'siyah', 'start');
  s += small(250, 170, 'sağlam: yüzlerce Ω – kΩ (kondansatör dolarken yükselir)');
  s += small(250, 184, 'şüpheli: < 10 Ω · kısa devre: 0–2 Ω, bip');
  return svg(s, 500, 196);
}

// ---------------------------------------------------------------- anlatım
export default {
  sections: [
    {
      id: 'ilke',
      title: 'Neden bir yöntem? Ucuzdan pahalıya, dıştan içe',
      blocks: [
        {
          p: 'Arıza bulmak tahmin oyunu değildir. Çırak cihazı açar, ilk gözüne çarpan kondansatörü değiştirir, olmazsa bir sonrakini; usta ise her cihazda **aynı sırayı** izler ve her adımda bir soruyu cevaplar. Bu sıra sana üç şey kazandırır: zaman (gereksiz parça sökmezsin), para (sağlam parçayı atmazsın) ve güvenlik (arızalı karta kontrolsüz enerji vermezsin). Bu bölüm diğer tüm arıza anlatımlarının iskeletidir; yukarıdaki **3B tezgâhta** aynı sırayı bir güç kartı üzerinde adım adım izleyebilirsin.',
        },
        {
          p: 'Yöntemin özü dört ilkedir:',
        },
        {
          list: [
            '**Ucuz testten pahalı teste:** önce soru sor, sonra bak, sonra kokla, sonra enerji vermeden ölç; en son enerji ver. Her adım bir öncekinden daha fazla risk ve zaman içerir.',
            '**Dıştan içe, kaynaktan yüke:** kablo, fiş, sigorta, giriş; sonra besleme rayları; en son işlemci ve yazılım. Enerji gelmeyen bir kartta işlemciyi suçlamak anlamsızdır.',
            '**Her ölçüm bir hipotezi doğrular ya da çürütür:** “Bu noktada 5 V bekliyorum çünkü…” demeden ölçme. Beklentisi olmayan ölçüm bilgi vermez.',
            '**Kök neden:** bozuk parçayı bulmak işin yarısıdır. O parçayı neyin bozduğunu (aşırı akım, ısı, gerilim darbesi, nem, kötü lehim) bulmazsan yeni parça da bozulur.',
          ],
        },
        {
          table: {
            head: ['Adım', 'Süre', 'Risk', 'Ne bulur?'],
            rows: [
              ['Şikâyet ve geçmiş', '2–5 dk', 'Yok', 'Arızanın türü, tetikleyen olay, önceki müdahale'],
              ['Gözle / büyüteçle inceleme', '5–10 dk', 'Yok', 'Yanık, şişme, çatlak lehim, korozyon, kırık'],
              ['Koku, ses', '1 dk', 'Yok', 'Yanmış direnç/trafo, ötme yapan bobin, kuru kondansatör'],
              ['Enerjisiz ölçüm (Ω, diyot)', '10–20 dk', 'Çok düşük', 'Kısa devre MOSFET/diyot, açık sigorta, kopuk yol'],
              ['Akım sınırlı ilk enerji', '5 dk', 'Düşük (kontrollü)', 'Aşırı akım çeken hat, çalışmayan kaynak'],
              ['Enerjili gerilim ölçümü', '10–30 dk', 'Orta', 'Eksik ray, yanlış regülatör çıkışı'],
              ['Sinyal izleme (osiloskop)', '15–60 dk', 'Orta', 'Durmuş saat, reset, iletişim, PWM'],
            ],
          },
        },
        {
          box: 'note',
          text: 'Bu sıra katı bir kural değil, varsayılan yoldur. Şikâyet “düştükten sonra ekran gelmiyor” ise gözle inceleme ve konnektör kontrolü öne çıkar; “gürültülü ses” ise sinyal izlemeye daha erken geçersin. Ama enerjisiz ölçümü atlayıp doğrudan prize takma alışkanlığı edinme.',
        },
      ],
    },
    {
      id: 'bilgi',
      title: 'Şikâyet ve geçmiş: arızanın hikâyesini dinle',
      blocks: [
        {
          p: 'Kullanıcı “bozuldu” der; senin işin bunu ölçülebilir bir belirtiye çevirmektir. Cihazı açmadan önce sorulacak birkaç soru, saatler sürecek aramayı dakikalara indirir. Cevapları bir not kâğıdına ya da iş fişine yaz; aşağıda kayıt tutmayı ayrıca anlatıyoruz.',
        },
        {
          table: {
            head: ['Soru', 'Neden önemli?', 'Cevaba göre ilk şüphe'],
            rows: [
              ['Ne oldu, nasıl fark ettin?', 'Ani mi, yavaş yavaş mı?', 'Ani + patlama sesi: kısa devre, sigorta; yavaş: kondansatör kuruması, ısınma'],
              ['Arıza öncesinde ne oldu?', 'Tetikleyen olay', 'Yıldırım/elektrik kesintisi: giriş katı, varistör; düşme: lehim, konnektör; sıvı: korozyon'],
              ['Hiç mi çalışmıyor, ara sıra mı?', 'Kalıcı / aralıklı ayrımı', 'Aralıklı: soğuk lehim, gevşek soket, ısıl arıza'],
              ['Isınınca/soğuyunca değişiyor mu?', 'Isıl bağımlılık', 'Çatlak lehim, kurumuş kondansatör, termal koruma'],
              ['Işık, ses, tık, koku var mı?', 'Kartın hangi bölümü canlı?', 'LED yanıyor ama açılmıyor: yardımcı besleme var, ana ray ya da işlemci'],
              ['Daha önce açıldı mı, tamir edildi mi?', 'Önceki müdahale', 'Yanlış parça, köprülenmiş sigorta, ters takılmış kondansatör'],
              ['Hangi adaptör/şarj aleti kullanıldı?', 'Yanlış gerilim/kutup', 'Ters kutup koruması, giriş TVS diyotu, regülatör'],
            ],
          },
        },
        {
          p: 'Sonra **arızayı kendin gör**. Kullanıcının tarifiyle senin gözlemin farklı olabilir: “hiç açılmıyor” dediği cihazın aslında güç LED’i yanıyordur ve yalnızca ekran gelmiyordur. Mümkünse cihazı kendi aksesuarıyla (adaptör, kablo, pil) bir kez dene. Ama cihazdan yanık kokusu geliyor, sıvı dökülmüş ya da kasası çatlamışsa **prize takma**; doğrudan gözle incelemeye geç.',
        },
        {
          box: 'tip',
          title: 'Basit olanı önce ele',
          text: 'Tamircilerin dilinde “önce priz, sonra kablo” diye bir söz vardır. Prizde gerilim var mı, uzatma kablosunun anahtarı açık mı, adaptörün kendisi çıkış veriyor mu (19 V adaptörün çıkışını yüksüz ölç: 19–20 V), pil takılı ve dolu mu? Gelen işlerin şaşırtıcı bir kısmı kart açılmadan biter.',
        },
      ],
    },
    {
      id: 'gozle',
      title: 'Gözle, kokuyla ve sesle inceleme',
      blocks: [
        {
          p: 'Enerji vermeden önce kartı iyi ışık altında, büyüteç ya da mikroskopla incele. Kartı ışığa tutup arkasından bak; yanmış yollar ve çatlaklar böyle daha iyi görünür. Kartın her iki yüzünü bölge bölge tara: önce güç girişi, sonra bulk kondansatör ve anahtarlama bölgesi, sonra regülatörler, en son kontrol bölümü.',
        },
        {
          table: {
            head: ['Görülen', 'Anlamı', 'Bakılacak ilgili anlatım'],
            rows: [
              ['Kararmış, kabarmış direnç; kart altında kahverengi leke', 'Aşırı akım; arkasında kısa devre', '**Yanmış veya değeri kaçmış direnç**'],
              ['Üstü kubbeleşmiş, altından sızmış elektrolitik', 'Kurumuş/şişmiş kondansatör (yüksek ESR)', '**Şişmiş veya kurumuş elektrolitik kondansatör**'],
              ['Camı kararmış ya da içi buğulu sigorta', 'Büyük kısa devre akımı', '**Sigorta atmış**'],
              ['Çatlamış, parçası kopmuş MOSFET/köprü diyot', 'Kısa devre + ısıl patlama', '**Kısa devre MOSFET, transistör ve köprü diyot**'],
              ['Bacak etrafında halka şeklinde çatlak lehim', 'Isıl yorulma, titreşim', '**Soğuk ve çatlak lehim**'],
              ['Yeşil/beyaz tuz birikintisi, karartılmış yol', 'Sıvı teması, korozyon', '**Sıvı teması ve korozyon**'],
              ['Kalkmış ped, kopuk yol, çizik', 'Mekanik hasar, önceki kötü tamir', '**Kopmuş yol ve kalkmış ped**'],
              ['Entegrede kabarcık, delik, çatlak', 'Aşırı ısınma, ESD ya da kısa devre', '**Entegre (IC) arızası, ESD ve ısınan çip**'],
            ],
          },
        },
        {
          p: '**Koku** güçlü bir ipucudur. Yanmış direnç ve kart (fenolik/FR-4) keskin, isli bir koku bırakır; yanmış trafo veya motor sargısı vernik kokar; elektrolitik kondansatör sızıntısı balığımsı ya da tatlımsı kokar. Kokunun en güçlü olduğu bölgeyi bulmak için kartı parça parça kokla.',
        },
        {
          p: '**Ses** de bilgi verir. Anahtarlamalı kaynakta kısa aralıklarla “tık tık” ya da “cıvıltı” sesi, kaynağın açılıp aşırı yük koruması nedeniyle kapandığını (hiccup kipi) gösterir: arıza çoğu zaman çıkış tarafında kısa devre ya da kurumuş çıkış kondansatörüdür. Bobinden gelen ince ötme, yükün çok yüksek ya da çok düşük olduğunu veya geri besleme döngüsünün kararsızlaştığını düşündürür. Rölede tık gelip yükün çalışmaması kontak arızasını işaret eder (bkz. **Röle arızası**).',
        },
        {
          box: 'mistake',
          title: 'İlk bulduğun yanık parçada durmak',
          text: 'Yanmış bir direnç gördün ve değiştirdin; cihazı taktın, yeni direnç de yandı. Direnç kendi kendine yanmaz: arkasındaki yük (kısa devre bir transistör, entegre ya da kondansatör) aşırı akım çekmiştir. Yanık parça arızanın **sonucudur**, nedeni değil. Görsel incelemede bulduğun her hasarlı parça için “bunu ne bozdu?” sorusunu yaz.',
        },
      ],
    },
    {
      id: 'enerjisiz',
      title: 'Enerji vermeden ölçüm: direnç ve diyot kipi',
      blocks: [
        {
          p: 'Kart gözle temiz görünüyorsa ya da hasarı bulduysan ama kök nedeni arıyorsan, enerji vermeden ölçüm yap. Bu adım güvenlidir ve kısa devreyi daha kartı yakmadan bulmanı sağlar. Şebeke kartında önce bulk kondansatörü ölç ve gerekirse boşalt (bkz. **Tamirde güvenlik**); pil/batarya varsa ayır.',
        },
        {
          steps: [
            '**Sigorta:** multimetreyi süreklilik (bip) kipine al; sigortanın iki ucuna değ. Sağlam: 0–0,5 Ω ve bip. OL: sigorta açık; kartta kısa devre ara.',
            '**Giriş:** fişin iki ucu arasında direnç ölç (cihaz anahtarı açık). SMPS için birkaç MΩ ya da OL normaldir (X kondansatörü ve bleeder). 0–10 Ω kısa devre demektir.',
            '**Köprü diyot ve MOSFET:** diyot kipinde her bacak çiftini iki yönde ölç. Sağlam diyot bir yönde 0,4–0,7 V, ters yönde OL. 0,00–0,05 V ve bip: kısa devre (bkz. **Kısa devre MOSFET, transistör ve köprü diyot**).',
            '**Raylar:** her besleme rayının (12 V, 5 V, 3,3 V, 1,8 V, çekirdek gerilimi) bir kondansatör ucunu bul ve GND’ye göre direncini ölç. Siyah prob GND’de, kırmızı rayda; sonra probları ters çevirip tekrar ölç.',
            '**Diyot kipi rayda:** birçok usta rayları diyot kipinde de ölçer: sağlam rayda entegrelerin koruma diyotları nedeniyle 0,3–0,7 V civarı değer görülür; 0,00–0,02 V kısa devredir. Bu değerleri sağlam kartla karşılaştırmak çok güçlüdür.',
          ],
        },
        { fig: figOhm(), caption: 'Ray direnci ölçümü: kırmızı prob raydaki bir kondansatörün ucuna, siyah prob GND’ye. Okuma kondansatör doldukça yükselir; son değeri not et.' },
        {
          table: {
            head: ['Ray / nokta', 'Sağlam kartta tipik', 'Şüpheli', 'Kısa devre'],
            rows: [
              ['12–19 V giriş rayı', '1 kΩ – birkaç 100 kΩ', '50–500 Ω', '< 5 Ω, bip'],
              ['5 V rayı', '200 Ω – 10 kΩ', '20–100 Ω', '< 2 Ω, bip'],
              ['3,3 V rayı (MCU’lu kart)', '100 Ω – 5 kΩ', '10–50 Ω', '< 2 Ω, bip'],
              ['1,0–1,8 V çekirdek rayı (büyük işlemci)', '2–50 Ω (normalde düşük!)', 'Sağlam karttan çok düşük', '< 0,5 Ω'],
              ['Diyot kipinde ray', '0,3–0,7 V', '0,1–0,2 V', '0,00–0,02 V, bip'],
            ],
          },
        },
        {
          box: 'warn',
          title: 'Düşük çekirdek direnci her zaman kısa değildir',
          text: 'Güçlü işlemcilerin (dizüstü, grafik kartı) çekirdek rayı sağlamken bile birkaç ohm, hatta 1 Ω’un altında okunabilir; çünkü yüzlerce paralel kondansatör ve dev bir silikon alanı vardır. Bu yüzden “düşük” demeden önce aynı model sağlam kartın değeriyle karşılaştır ya da şemadaki ölçüm notlarına bak.',
        },
        {
          p: 'Ölçerken multimetrenin ohm kipinde problardan küçük bir gerilim (0,3–3 V) uygulandığını unutma: büyük kondansatörlü raylarda okuma önce düşük başlar, kondansatör doldukça yükselir. Kısa devrede ise okuma hiç yükselmez, sabit kalır. Bu davranış farkı da bir ipucudur.',
        },
      ],
    },
    {
      id: 'ilkenerji',
      title: 'İlk enerji: akım sınırlı besleme ve seri lamba',
      blocks: [
        {
          p: 'Enerjisiz ölçümler temiz çıktıysa ya da parçaları değiştirdiysen, karta ilk enerjiyi **kontrollü** ver. Amaç: kartta hâlâ bir kısa devre varsa, yeni taktığın parçaların ve kart yollarının yanmasını önlemek. Düşük gerilimli kartlarda bunu akım sınırlı ayarlı güç kaynağıyla, şebeke kartlarında seri lambayla yaparsın.',
        },
        { h: 'Akım sınırlı ayarlı güç kaynağı (düşük gerilim kartları)' },
        {
          steps: [
            'Kaynağın çıkışı kapalıyken gerilimi kartın nominal giriş gerilimine ayarla (ör. 12,0 V).',
            'Akım sınırını önce düşük tut: kartın normal boşta akımının 1,5–2 katı (bilmiyorsan 100–200 mA ile başla).',
            'Çıkış uçlarını kısa devre ederek akım sınırının çalıştığını gör (ekranda CC yanar), sonra karta bağla.',
            'Çıkışı aç ve ekranı izle. **CV** (sabit gerilim) kipinde kalıyor ve akım makulse kart kısa devre değildir. **CC** (sabit akım) kipine geçip gerilim düşüyorsa kart sınırdan fazla akım çekiyor: hat kısa devre ya da aşırı yük.',
            'Akım zamanla yavaşça artıyorsa bir parça ısınıyordur; gücü kes ve parmak/termal kamera ile bul.',
          ],
        },
        {
          p: 'Akım sınırlı kaynak bir kısa devre bulma aletine de dönüşür: kısa devre raya, rayın nominal geriliminden düşük bir gerilimle (ör. 3,3 V ray için 1 V) bilinçli olarak akım basarsın; kısa devre parça bu gücü harcar ve ısınır. Buna **akım enjeksiyonu** denir; ayrıntısı **Tamir aletleri ve ölçüm teknikleri** bölümünde.',
        },
        {
          example: {
            title: 'Akım enjeksiyonu ile kısa parçayı bulmak',
            q: `Bir kontrol kartında 3,3 V rayı GND’ye ${fmt(R_RAIL, 1)} Ω okunuyor; sağlam kartta 1,2 kΩ. Kaynağı 1,0 V / ${fmt(I_INJ, 1)} A’e ayarlayıp raya bağlarsan ne olur?`,
            given: [`Ray direnci ≈ ${fmt(R_RAIL, 1)} Ω`, `Akım sınırı ${fmt(I_INJ, 1)} A`, 'Gerilim sınırı 1,0 V (rayın nominalinin altında)'],
            steps: [
              `Kaynak ${fmt(I_INJ, 1)} A’de CC kipine geçer; ray gerilimi V = I·R = ${fmt(I_INJ, 1)} × ${fmt(R_RAIL, 1)} = ${fmt(V_INJ, 2)} V olur (1 V sınırının altında).`,
              `Kısa devre noktada harcanan güç P = V·I ≈ ${fmt(P_INJ, 2)} W. Bu güç tek bir küçük parçada (ör. 0402 kondansatör) toplanır ve onu birkaç saniyede belirgin ısıtır.`,
              'Gerilim 1 V’un altında kaldığı için raydaki sağlam entegrelere zarar vermez (nominal 3,3 V).',
              'Termal kamera, parmak ucu ya da izopropil alkol buharlaşma testiyle ısınan parçayı bul.',
            ],
            result: `Ray ${fmt(V_INJ, 2)} V’ta, kısa devre parça ≈ ${fmt(P_INJ, 2)} W ile ısınır; sağlam entegreler zarar görmez. Isınan parça kısa devre kaynağıdır.`,
          },
        },
        { h: 'Seri lamba (şebeke kartları)' },
        {
          p: `Şebeke kartlarında ilk enerjiyi fazın üzerine seri bağlanan ${L60}–${L100} W’lık akkor ampul üzerinden verirsin. ${L100} W ampulün sıcak direnci ≈ ${fmt(R100, 0)} Ω’dur, soğukken bunun yaklaşık onda biri (≈ ${fmt(R100_COLD, 0)} Ω). Kart tam kısa devre olsa bile hattan ≈ ${fmt(I100 * 1000, 0)} mA’den fazla akım çekilemez; ${L60} W ampulle bu ≈ ${fmt(I60 * 1000, 0)} mA’dir.`,
        },
        { fig: figSeriesLamp(), caption: 'Seri lamba: ampul fazla seri bağlanır. Sağlam kartta bulk kondansatör dolarken ampul bir an parlar, sonra söner ya da hafifçe kızarır.' },
        {
          table: {
            head: ['Ampul davranışı', 'Anlamı', 'Sonraki adım'],
            rows: [
              ['Bir an parlar, sonra söner/çok hafif kızarır', 'Giriş katı sağlam; kaynak boşta az akım çekiyor', 'Çıkışları ölç, yük altında dene'],
              ['Sürekli tam parlak', 'Kısa devre: köprü, bulk C, MOSFET ya da PFC', 'Gücü kes, enerjisiz ölçüme dön'],
              ['Yarı parlak, sabit', 'Aşırı yük ya da kısmi kısa (ör. sızdıran MOSFET)', 'Isınan parçayı ara, çıkış yükünü ayır'],
              ['Ritmik yanıp sönme', 'Kaynak başlayıp korumaya giriyor (hiccup)', 'Çıkış kısa devresi, geri besleme, besleme kondansatörü'],
              ['Hiç yanmaz', 'Devre açık (sigorta, NTC, anahtar, kablo)', 'Girişten itibaren süreklilik ölç'],
            ],
          },
        },
        {
          calc: {
            title: 'Seri lamba hesaplayıcı',
            inputs: [
              { k: 'p', label: 'Ampul gücü', v: 100, unit: 'W' },
              { k: 'v', label: 'Şebeke gerilimi', v: 230, unit: 'V' },
              { k: 'cihaz', label: 'Test edilen cihazın gücü', v: 65, unit: 'W' },
            ],
            out: (q) => {
              const p = Number(q.p);
              const v = Number(q.v);
              const c = Number(q.cihaz);
              if (!(p > 0) || !(v > 0) || !(c >= 0)) return 'Ampul gücü ve gerilim sıfırdan büyük olmalı.';
              const r = (v * v) / p;
              const i = v / r;
              const rc = r / 12;
              const ip = v / rc;
              let note = '';
              if (c > p * 0.8) note = ' Cihazın gücü ampule yakın ya da büyük: sağlam cihazda bile ampul parlak yanar ve cihaz düşük gerilimde kalır; yükü ayırarak dene ya da daha büyük ampul seç.';
              else note = ' Ampul cihazın boşta çalışmasına izin verir; kısa devrede sürekli parlak yanar.';
              return `Sıcak direnç ≈ ${fmt(r, 0)} Ω · en fazla akım ≈ ${fmt(i * 1000, 0)} mA · soğuk direnç ≈ ${fmt(rc, 0)} Ω (ilk anda ≈ ${fmt(ip, 1)} A tepe).${note}`;
            },
          },
        },
        {
          example: {
            title: 'Seri lambada dizüstü adaptörü',
            q: `${ADP_P} W’lık bir dizüstü adaptörünü tamir ettin ve ${L100} W ampulle seri lambaya bağladın. Yüksüzken ampul söndü, çıkış 19,5 V. Adaptöre dizüstünü bağlayınca ampul parladı ve çıkış 12 V’a düştü. Adaptör hâlâ arızalı mı?`,
            given: [`Ampul ${L100} W → sıcak ≈ ${fmt(R100, 0)} Ω, en fazla ≈ ${fmt(I100 * 1000, 0)} mA`, `Adaptör tam yükte şebekeden ≈ ${fmt(ADP_IIN, 2)} A çeker (verim ≈ %88, güç faktörü ≈ 0,6)`],
            steps: [
              'Yüksüz testte ampulün sönmesi ve 19,5 V çıkış, giriş katının ve kaynağın sağlam olduğunu gösterir.',
              `Yük altında adaptörün çekmek istediği akım (≈ ${fmt(ADP_IIN, 2)} A) ampulün sınırına yakın; ampul üzerinde gerilim düşer, bulk kondansatör tam dolamaz.`,
              'Kaynak düşük giriş geriliminde çıkış gücünü sağlayamaz ve çıkış düşer ya da korumaya girer. Bu ampulün etkisidir, arıza değildir.',
              'Ampulü köprüle (ya da ayırma trafosu üzerinden doğrudan besle) ve yük altında çıkışı tekrar ölç; 19 V civarında kalmalı.',
            ],
            result: 'Seri lamba yük testine uygun değildir: yüksüz testte geçen adaptörü yük testi için ampulsüz (ama ayırma trafosu ve RCD ile) dene.',
          },
        },
      ],
    },
    {
      id: 'raylar',
      title: 'Rayları kaynaktan yüke ölçmek ve yarıya bölme',
      blocks: [
        {
          p: 'Kart kısa devre değilse ve enerjiyi güvenle verebiliyorsan, şimdi gücün nerede kaybolduğunu bulursun. Kural basit: **gücü kaynağından yüküne doğru izle.** Giriş soketi → sigorta → ters kutup koruması → ana regülatör → ikincil regülatörler → yük. Her bloğun girişini ve çıkışını ölç; girişi doğru, çıkışı yanlış olan blok arızalı blok ya da onun yükü kısa devredir.',
        },
        {
          p: 'Blok sayısı arttıkça baştan sona tek tek ölçmek uzun sürer. **Yarıya bölme** (half-split) yöntemi işi logaritmik hale getirir: zincirin ortasından ölç; değer doğruysa arıza sağ yarıda, yanlışsa sol yarıdadır. Sonra kalan yarının ortasını ölç ve böyle devam et. ' + STAGES + ' bloklu bir zincirde tek tek ölçmek en kötü durumda ' + (STAGES - 1) + ' ölçüm, yarıya bölme ise en fazla ' + HALF_STEPS + ' ölçüm ister.',
        },
        { formula: 'n<sub>ölçüm</sub> ≤ ⌈log<sub>2</sub> N⌉', where: 'N: zincirdeki blok (aşama) sayısı; n: en kötü durumda gereken ölçüm sayısı.' },
        { fig: figRails(), caption: 'Güç zinciri ve test noktaları (TP). Ortadan başlayan yarıya bölme ile 3 ölçümde arızalı blok (buck dönüştürücü) bulunur.' },
        {
          steps: [
            'Siyah probu kartın soğuk taraf GND’sine timsah klipsle sabitle (giriş konnektörünün eksi ucu ya da büyük bir kondansatörün eksi bacağı).',
            'Kartın blok şemasını çıkar: hangi regülatör hangi rayı üretiyor? Regülatörleri bobinlerinden (buck), üç bacaklı SOT-223/SOT-23 paketlerinden (LDO) ve yanlarındaki büyük kondansatörlerden tanırsın.',
            'Zincirin ortasındaki noktayı ölç; beklenen değerle karşılaştır.',
            'Doğruysa sağa, yanlışsa sola git; kalan parçanın ortasını ölç.',
            'Arızalı bloğu bulduğunda o bloğun içine gir: regülatörün girişi var mı, EN (etkinleştirme) pini yüksek mi, geri besleme direnç bölücüsü doğru mu, çıkışı yük tarafından kısa devreye çekiliyor mu?',
            'Çıkış düşükse yükü ayırmayı dene: regülatörün çıkışındaki bir bobini, 0 Ω direnci ya da sigortayı sökerek çıkışı yüksüz ölç. Yüksüzken doğruysa sorun yüktedir; değilse regülatördedir.',
          ],
        },
        {
          example: {
            title: 'Yarıya bölme ile ölü 3,3 V rayı',
            q: 'Bir kontrol kartı hiç açılmıyor. 12 V girişte, 3,3 V rayı 0 V. Zincir: jak → sigorta → ters kutup MOSFET → buck (12→5 V) → LDO (5→3,3 V) → MCU. Hangi sırayla ölçersin?',
            given: ['Giriş 12 V var', '3,3 V rayı 0 V', 'Ray direnci GND’ye 1,1 kΩ (kısa devre değil)'],
            steps: [
              'Ortadan başla: buck girişi (TP3). 11,9 V ölçüldü → jak, sigorta ve ters kutup koruması sağlam; arıza sağ yarıda.',
              'Sağ yarının ortası: buck çıkışı / LDO girişi (TP4). 0 V ölçüldü → arıza buck bloğunda (LDO’ya henüz bakmaya gerek yok).',
              'Buck’ın EN pinini ölç: 0 V. Şemaya göre EN, 100 kΩ ile girişe çekilmeli; direnç ölçüldü: açık devre (OL).',
              'Direnç değiştirildi; buck çıkışı 5,0 V, LDO çıkışı 3,3 V. Kök neden araştırması: direnç neden açıldı? Kart üzerinde mekanik çatlak bulundu (düşme izi), çevredeki lehimler de tazelendi.',
            ],
            result: 'Üç ölçümde arızalı blok (buck) bulundu, dördüncü ölçümde kök parça (açık EN direnci) belirlendi.',
          },
        },
        {
          box: 'tip',
          title: 'Bir rayın “var” olması yetmez',
          text: 'Bir ray 3,3 V gösterebilir ama üzerinde 300 mV’luk dalgalanma (ripple) ya da açılışta çok yavaş yükselme olabilir. Multimetre bunu göremez. Ray doğru ama kart yine çalışmıyorsa, rayı osiloskopla AC kuplajda da incele; kurumuş çıkış kondansatörü burada ortaya çıkar.',
        },
      ],
    },
    {
      id: 'sinyal',
      title: 'Sinyal izleme, blok şema, şema okuma ve karşılaştırma',
      blocks: [
        {
          p: 'Tüm besleme rayları doğru ama cihaz hâlâ çalışmıyorsa sıra **sinyallere** gelir. Bir dijital kartın çalışması için güç dışında üç şey gerekir: **saat** (kristal ya da osilatör salınıyor mu), **reset** (reset hattı doğru seviyede mi, yani işlemci reset’te takılı kalmamış mı) ve **etkinleştirme/hazır** sinyalleri (power-good, enable). Analog bir kartta (ses yükselteci, sensör arabirimi) ise sinyali girişten çıkışa doğru izlersin: kaynakta sinyal var mı, ilk katın çıkışında var mı, ikincinin…',
        },
        {
          table: {
            head: ['Sinyal', 'Nerede ölçülür', 'Beklenen', 'Arızalı görünüm'],
            rows: [
              ['Kristal / saat', 'Kristalin iki bacağı (osiloskop ×10 prob)', '8–25 MHz sinüs benzeri salınım', 'Düz çizgi: kristal, yük kondansatörü ya da MCU'],
              ['Reset', 'MCU RST/NRST pini', 'Açılışta kısa 0, sonra sürekli 3,3 V', 'Sürekli 0 V: reset devresi, gözetleyici (watchdog) ya da kısa devre buton'],
              ['Power-good / EN', 'Regülatör PG pini, EN pini', 'Ray oturunca yüksek', 'Düşük kalır: ray hedefe ulaşamıyor'],
              ['PWM sürücü', 'MOSFET kapısı (G)', 'Kare dalga, 5–15 V tepe', 'Sinyal yok: kontrol entegresi ya da beslemesi'],
              ['Ses / analog sinyal', 'Her katın girişi ve çıkışı', 'Kazançla büyüyen dalga', 'Bir katta kaybolur ya da bozulur'],
              ['Veri hattı (I²C, UART)', 'SDA/SCL, TX/RX', 'Hareketli dijital paketler', 'Hep 0 ya da hep 1: çekme direnci, kısa devre çip'],
            ],
          },
        },
        { h: 'Blok şema çiz, sonra şemaya bak' },
        {
          p: 'Elinde servis şeması (schematic) varsa altın değerindedir: raylar, test noktaları ve çoğu zaman beklenen gerilimler yazılıdır. Şema yoksa kendi **blok şemanı** çiz: kartın üzerinde büyük parçaları gruplara ayır (giriş/koruma, güç dönüşümü, kontrol, sürücüler, çıkış) ve aralarındaki güç ve sinyal akışını oklarla göster. Parça kodlarını (ör. AMS1117, TL431, LM358) yaz ve veri sayfalarından (datasheet) pin görevlerini öğren: hangi pin giriş, hangisi çıkış, hangisi EN ya da geri besleme. Bu çizim 15 dakika sürer ama aramanın tamamını yönlendirir.',
        },
        { h: 'Bilinen sağlam kartla karşılaştırma' },
        {
          p: 'Aynı modelden sağlam bir kartın varsa en güçlü teşhis aracın odur. İki kartı yan yana koy ve aynı noktalarda **aynı kipte** ölç: diyot kipinde raylar, Ω kipinde pinler, enerjili durumda gerilimler. Arızalı kartta farklı çıkan nokta seni doğrudan sorunlu bölgeye götürür. Elinde sağlam kart yoksa simetriden yararlan: çok kanallı devrelerde (stereo yükselteç, çok fazlı regülatör, 4 kanallı sürücü) sağlam kanal, arızalı kanalın “sağlam kartı”dır.',
        },
        {
          box: 'example',
          title: 'Simetri ile karşılaştırma',
          text: 'Stereo yükselteçte sol kanal sessiz. Diyot kipinde sağ kanal çıkış transistörlerinin bacakları 0,52 / 0,53 V, sol kanalda 0,52 / OL ölçülüyor. Sol kanal sürücü transistörünün baz-emiter eklemi açık; transistör değiştirildi, sonra onu neyin bozduğu (hoparlör kablosunun kısa devresi) bulundu.',
        },
        {
          p: '**🔬 Simülatörde dene** düğmeli arıza anlatımlarında aynı yöntemi sanal devrede uygulayabilirsin: devreyi çalıştırır, problarla noktaları ölçer, beklenen ile ölçülen değeri karşılaştırarak arızalı parçayı bulursun. Bu, gerçek kartta enerji vermeden önce sırayı alışkanlık hâline getirmek için iyi bir alıştırmadır.',
        },
      ],
    },
    {
      id: 'karar',
      title: 'Karar ağacı: hepsi bir arada',
      blocks: [
        {
          p: 'Aşağıdaki karar ağacı bu bölümdeki adımları tek bir akışta toplar. Her kutuda bir soru vardır; cevaba göre sağa (bulgu var: o konuya ait arıza anlatımına git) ya da aşağıya (bir sonraki, daha pahalı teste geç) ilerlersin. Kesik çizgili kutulardan işin bitince ağaca geri dönersin: çoğu kartta birden fazla arıza vardır ve kök neden genellikle zincirin başka bir yerindedir.',
        },
        { fig: figTree(), caption: 'Sistematik arıza bulma karar ağacı: her adım bir öncekinden daha pahalı ve risklidir; bulgu çıkan dalda (kesik kutular) ilgili arıza anlatımına git.' },
        {
          table: {
            head: ['Belirti', 'İlk bakılacak yer', 'Sık kök neden'],
            rows: [
              ['Hiç ışık yok, ses yok', 'Kablo, sigorta, giriş, bulk C', 'Kısa devre köprü/MOSFET → sigorta atmış'],
              ['LED yanıyor, cihaz açılmıyor', 'Ana raylar, regülatör EN, reset, saat', 'Kurumuş kondansatör, regülatör, çatlak lehim'],
              ['Açılıp kapanıyor, tıklıyor', 'Çıkış kondansatörleri (ESR), çıkış kısa devresi', 'Yüksek ESR, sızdıran diyot'],
              ['Isınınca kesiliyor', 'Lehimler, soğutucu, termal macun', 'Çatlak lehim, kurumuş macun, toz'],
              ['Dokununca/sallayınca çalışıyor', 'Konnektör, soket, lehim', 'Kırık soket bacağı, kalkmış ped'],
              ['Yanık kokusu, duman', 'Gözle inceleme, yanık bölge', 'Aşırı akım, kısa devre, nem'],
            ],
          },
        },
      ],
    },
    {
      id: 'kayit',
      title: 'Kayıt tutma ve işi bitirme',
      blocks: [
        {
          p: 'Tamircinin defteri, onun ikinci beynidir. Her iş için kısa bir kayıt tut: cihaz modeli, şikâyet, yaptığın ölçümler (beklenen ve ölçülen), bulduğun arıza, değiştirdiğin parçalar (eski ve yeni değerleri, paket ve sınıfları), kök neden ve test sonuçları. Bu kayıt üç işe yarar: aynı modelin ikinci arızasında saatler kazandırır, müşteriye ne yaptığını açıklamanı sağlar ve kendi hatalarından öğrenirsin.',
        },
        {
          list: [
            '**Sökmeden önce fotoğraf çek:** kablo yönleri, konnektör sırası, vida yerleri, parça yönleri (diyot, elektrolitik kutbu, entegre çentiği).',
            '**Vidaları düzenle:** manyetik tepsi ya da bölmeli kutuda, söküldükleri sırayla. Farklı uzunluktaki vidalar yanlış yere takılırsa kartı delebilir.',
            '**Ölçümleri tabloya yaz:** “TP3: beklenen 11,9 V, ölçülen 11,9 V ✓” biçiminde. Hangi noktayı ölçtüğünü yazmadığın ölçüm, yarım saat sonra yok hükmündedir.',
            '**Eski parçayı hemen atma:** test bitene kadar sakla; yeni parçayla sorun çözülmezse karşılaştırırsın.',
            '**İş bittiğinde:** tüm vidalar, kalkanlar, termal pedler, yalıtım bantları ve kasa topraklaması yerinde mi? Bir dizi test daha: uzun süre çalıştırma (ısınma testi), yük altında deneme.',
          ],
        },
        {
          table: {
            head: ['Kayıt alanı', 'Örnek'],
            rows: [
              ['Cihaz / kart', '12 V kontrol kartı, rev. B'],
              ['Şikâyet', 'Hiç açılmıyor, düşme sonrası'],
              ['Bulgular', 'TP3 11,9 V ✓, TP4 0 V ✗, EN 0 V ✗, R(EN) OL'],
              ['Değiştirilen', 'R12 100 kΩ 0603 %1 (eski: açık)'],
              ['Kök neden', 'Düşme → karton çatlağı → direnç kopması; çevre lehimler tazelendi'],
              ['Test', 'Akım sınırlı 12 V / 0,3 A: boşta 85 mA ✓, 1 saat çalıştırma ✓'],
            ],
          },
        },
        {
          box: 'mistake',
          title: 'Aynı anda birçok parçayı değiştirmek',
          text: '“Ne olur ne olmaz” diye tüm elektrolitikleri, regülatörleri ve sigortayı bir kerede değiştirmek bazen cihazı çalıştırır, ama neyin arızalı olduğunu öğrenemezsin; yeni bir hata (ters takılmış kondansatör, köprülenmiş lehim) eklenirse onu da bulamazsın. Değişikliği küçük adımlarla yap ve her adımdan sonra ölç. İstisna: bilinen yaygın arıza deseni (ör. belirli bir kaynağın tüm çıkış kondansatörlerinin kuruması) ve ölçümle doğrulanmış durumlar.',
        },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Sıra: şikâyet → gözle/koku/ses → enerjisiz ölçüm → akım sınırlı ilk enerji → raylar → sinyaller → karşılaştırma → onar → test → kaydet.',
            'Her ölçümden önce beklentini söyle; beklentisi olmayan ölçüm bilgi vermez.',
            'Enerjisiz ölçümde sigorta (bip, 0 Ω), köprü/MOSFET (diyot kipi 0,4–0,7 V) ve rayların GND’ye direnci kontrol edilir.',
            `Düşük gerilim kartlarında akım sınırlı kaynak, şebeke kartlarında seri lamba (${L100} W ≈ ${fmt(I100 * 1000, 0)} mA en fazla) ile ilk enerji verilir.`,
            `Gücü kaynaktan yüke izle; yarıya bölme ${STAGES} bloklu zinciri en fazla ${HALF_STEPS} ölçümde çözer.`,
            'Raylar doğruysa saat, reset ve enable sinyallerine bak; sağlam kart ya da simetrik kanal en güçlü karşılaştırmadır.',
            'Yanık parça sonuçtur; kök nedeni bulmadan iş bitmez.',
            'Fotoğraf, ölçüm tablosu ve tamir kaydı bir sonraki işte saat kazandırır.',
          ],
        },
        {
          check: [
            { q: 'Neden önce enerjisiz ölçüm yapılır, sonra enerji verilir?', a: 'Kısa devre varsa enerji vermek yeni parçaları ve kart yollarını yakar; enerjisiz ölçüm risksizdir ve kısa devreyi önceden bulur.' },
            { q: `${L100} W’lık seri lambada kart tam kısa devre olsa bile şebekeden en fazla yaklaşık ne kadar akım çekilir?`, a: `Sıcak direnç ≈ ${fmt(R100, 0)} Ω olduğundan ≈ ${fmt(I100 * 1000, 0)} mA.` },
            { q: 'Akım sınırlı kaynakta ekran CC’ye geçip gerilim düşüyorsa ne anlarsın?', a: 'Kart ayarlanan sınırdan fazla akım çekiyor: kısa devre ya da aşırı yük var; gücü kes ve kısa devreyi ara.' },
            { q: 'Altı bloklu bir güç zincirinde yarıya bölmeye nereden başlarsın?', a: 'Zincirin ortasından (ör. 3. bloğun girişi/çıkışı); doğruysa sağ, yanlışsa sol yarıya geçip yine ortadan ölçersin.' },
            { q: 'Tüm raylar doğru ama MCU’lu kart çalışmıyor. İlk bakacağın üç sinyal nedir?', a: 'Saat (kristal salınımı), reset hattı ve enable/power-good sinyalleri.' },
            { q: 'Yanmış bir direnci değiştirip doğrudan enerji vermek neden yanlıştır?', a: 'Direnç genellikle arkasındaki kısa devre nedeniyle yanmıştır; kök nedeni bulmadan enerji verirsen yeni direnç de yanar.' },
            { q: 'Sağlam bir kartın yoksa karşılaştırma için neyi kullanabilirsin?', a: 'Çok kanallı devrelerde sağlam kanalı (simetri), servis şemasındaki değerleri ya da veri sayfasındaki tipik değerleri.' },
          ],
        },
      ],
    },
  ],
};
