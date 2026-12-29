// Elektrikçinin El Kitabı — El aletleri ve ölçü aletleri
import { svg, wire, dot, text, small, lamp, arrow, box, mcb } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Pens ampermetre ile güç
const P1_U = 230;
const P1_I = 8.4;
const P1_PF = 0.95;
const P1 = P1_U * P1_I * P1_PF;
const P3_U = 400;
const P3_I = 12;
const P3_PF = 0.85;
const P3 = Math.sqrt(3) * P3_U * P3_I * P3_PF;
const P3_S = Math.sqrt(3) * P3_U * P3_I;
// True RMS: ±10 V kare dalga, ortalama duyarlı (sinüse kalibre) ölçer
const SQ = 10;
const FF = Math.PI / (2 * Math.sqrt(2)); // sinüs biçim katsayısı ≈ 1,111
const SQ_AVG_READ = SQ * FF;
const SQ_ERR = (SQ_AVG_READ / SQ - 1) * 100;
// Yalıtım ölçümü: paralel devreler
const INS = [12, 25, 3.5];
const INS_TOT = 1 / INS.reduce((a, r) => a + 1 / r, 0);
// Toprak direnci: 3 kazık okumaları
const EARTH = [
  ['%52', 18.6],
  ['%62', 19.1],
  ['%72', 19.5],
];
const E_AVG = EARTH.reduce((a, [, r]) => a + r, 0) / EARTH.length;
const E_DEV = Math.max(...EARTH.map(([, r]) => Math.abs(r - E_AVG))) / E_AVG * 100;
const RA_MAX = 50 / 0.03;
// Çevrim empedansı
const ZS = 0.85;
const IK = 230 / ZS;
const IB16 = 5 * 16;
const IC16 = 10 * 16;
// Multimetre akım kademesi hatası: 10 A kademesi iç direnci ~ 0,01 Ω kabul
const R_SHUNT = 0.01;
const I_SC = 230 / R_SHUNT;
// Ölçülen Zs için pay: soğukta ölçülen değer sınırın 0,8 katını geçmesin (sıcakta direnç artar)
const ZMAX_C16 = 230 / IC16;
const ZOK_C16 = ZMAX_C16 * 0.8;
// Kaçak akım taraması: aynı 30 mA RCD altındaki linyelerin L+N okumaları (mA)
const LEAK = [['Salon prizleri', 3.2], ['Yatak odası', 1.8], ['Mutfak', 11.5], ['Çalışma odası', 3.1]];
const LEAK_SUM = LEAK.reduce((a, [, i]) => a + i, 0);
const LEAK_LIM = 0.3 * 30; // sürekli kaçak için önerilen üst sınır: 0,3·IΔn
const LEAK_REST = LEAK_SUM - LEAK[2][1];
// Pens çenesinden tur sayısı
const TURN_N = 5;
const TURN_I = 1.6;

// ---------------------------------------------------------------- şekiller
const meter = (x, y, sym) => `<circle class="sk-s" cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="sk-m">${sym}</text>`;
const src = (x, y) => `<circle class="sk-s" cx="${x}" cy="${y}" r="13"/><path class="sk-s" d="M${x - 7} ${y} Q${x - 3.5} ${y - 7} ${x} ${y} Q${x + 3.5} ${y + 7} ${x + 7} ${y}"/>`;

function figMeterConn() {
  let s = '';
  // Sol: gerilim ölçümü (paralel)
  s += text(115, 18, 'Gerilim: paralel');
  s += src(40, 100) + small(57, 104, '230 V', 'start');
  s += wire('L1', [[40, 87], [40, 50], [170, 50], [170, 89]]);
  s += wire('N', [[40, 113], [40, 150], [170, 150], [170, 111]]);
  s += lamp(170, 100);
  s += dot(130, 50) + dot(130, 150);
  s += wire('any', [[130, 50], [130, 87]]) + wire('any', [[130, 113], [130, 150]]);
  s += meter(130, 100, 'V');
  s += small(115, 172, 'yük çalışırken uçlar iki noktaya');
  s += small(115, 184, 'dokunur; devre açılmaz');
  // Sağ: akım ölçümü (seri)
  const o = 250;
  s += text(o + 115, 18, 'Akım: seri');
  s += src(o + 40, 100) + small(o + 57, 104, '230 V', 'start');
  s += wire('L1', [[o + 40, 87], [o + 40, 50], [o + 87, 50]]);
  s += meter(o + 100, 50, 'A');
  s += wire('any', [[o + 113, 50], [o + 190, 50], [o + 190, 89]]);
  s += lamp(o + 190, 100);
  s += wire('N', [[o + 40, 113], [o + 40, 150], [o + 190, 150], [o + 190, 111]]);
  s += small(o + 115, 172, 'devre açılır, ölçer araya girer;');
  s += small(o + 115, 184, 'uçlar A/mA girişinde');
  s += `<path class="sk-s hb-dash" d="M245 30 V190"/>`;
  return svg(s, 500, 196);
}

function figClamp() {
  let s = '';
  const jaw = (x, y) => `<ellipse class="sk-s" cx="${x}" cy="${y}" rx="34" ry="24"/><path class="sk-s" d="M${x} ${y + 24} V${y + 50}"/><rect class="sk-s" x="${x - 16}" y="${y + 50}" width="32" height="40" rx="4"/>`;
  const panels = [
    [80, 'Doğru: tek iletken', 'L', ['L1'], 'okuma = I'],
    [250, 'Yanlış: L ve N birlikte', 'L+N', ['L1', 'N'], 'okuma ≈ 0'],
    [420, 'Kaçak akım pensi', 'L+N', ['L1', 'N'], 'okuma = IΔ (mA)'],
  ];
  for (const [x, t, , ws, r] of panels) {
    s += text(x, 18, t);
    s += jaw(x, 70);
    ws.forEach((k, i) => {
      const dx = ws.length === 1 ? 0 : i ? 8 : -8;
      s += wire(k, [[x + dx, 34], [x + dx, 106]]);
    });
    s += small(x, 176, r);
  }
  s += small(80, 136, 'A') + small(250, 136, 'A') + small(420, 136, 'mA');
  s += small(250, 196, 'Gidiş ve dönüş akımı ters yönlü: pens içinde manyetik alanlar birbirini götürür.');
  return svg(s, 500, 206);
}

function figCat() {
  let s = '';
  const zones = [
    [10, 120, 'CAT IV', 'şebeke bağlantısı'],
    [130, 130, 'CAT III', 'bina tesisatı'],
    [260, 120, 'CAT II', 'prize takılan'],
    [380, 110, 'CAT I / O', 'elektronik'],
  ];
  zones.forEach(([x, w, a, b], i) => {
    s += `<rect class="${i === 0 ? 'hb-danger' : i === 1 ? 'hb-zone' : 'hb-fill'}" x="${x}" y="24" width="${w - 4}" height="170" rx="6"/>`;
    s += text(x + (w - 4) / 2, 40, a) + small(x + (w - 4) / 2, 54, b);
  });
  // havai hat ve sayaç
  s += wire('L1', [[14, 110], [60, 110]]);
  s += `<rect class="sk-s" x="60" y="94" width="34" height="32" rx="3"/>` + small(77, 114, 'kWh');
  s += small(64, 146, 'sayaç, ana');
  s += small(64, 158, 'giriş kablosu');
  s += wire('L1', [[94, 110], [150, 110]]);
  // dağıtım panosu
  s += `<rect class="sk-s" x="150" y="80" width="40" height="70" rx="3"/>`;
  s += mcb(170, 88);
  s += small(196, 160, 'pano, MCB,');
  s += small(196, 172, 'sabit tesisat');
  s += wire('L1', [[190, 110], [288, 110]]);
  // priz ve cihaz
  s += `<path class="sk-s" d="M276 98 A12 12 0 0 1 300 98 M276 98 H300 M288 98 V108"/>`;
  s += box(300, 120, 40, 34);
  s += small(320, 141, 'cihaz');
  s += wire('any', [[288, 108], [288, 137], [300, 137]]);
  s += small(318, 172, 'priz ve fişli');
  s += small(318, 184, 'cihazlar');
  // elektronik
  s += box(388, 100, 92, 40);
  s += small(434, 118, 'ayrılmış,');
  s += small(434, 130, 'korumalı devre');
  s += wire('any', [[340, 137], [370, 137], [370, 120], [388, 120]]);
  s += arrow(470, 210, 20, 210);
  s += small(245, 224, 'kaynağa (sola) yaklaştıkça darbe gerilimi ve kısa devre gücü büyür');
  return svg(s, 490, 232);
}

// Klemense giren uç: doğru ve yanlış hazırlık (6 küçük resim)
function figWireEnds() {
  const T = 96; // klemensin sol kenarı (kutu içi)
  const cell = (ox, oy, title, draw, note, ok) => {
    let s = `<rect class="${ok ? 'hb-fill' : 'hb-danger'}" x="${ox + 4}" y="${oy + 4}" width="158" height="104" rx="6"/>`;
    s += text(ox + 83, oy + 20, title);
    s += `<rect class="sk-s" x="${ox + T}" y="${oy + 40}" width="46" height="40" rx="3"/>`;
    s += draw(ox, oy + 62);
    // vida: klemensin üstünden bastırır
    s += `<path class="sk-s" d="M${ox + T + 23} ${oy + 34} V${oy + 57} M${ox + T + 14} ${oy + 34} H${ox + T + 32} M${ox + T + 16} ${oy + 57} H${ox + T + 30}"/>`;
    s += small(ox + 83, oy + 98, note);
    return s;
  };
  const ins = (x1, x2, y) => `<rect class="hb-zone" x="${x1}" y="${y - 7}" width="${x2 - x1}" height="14"/><rect class="sk-s" x="${x1}" y="${y - 7}" width="${x2 - x1}" height="14" rx="2"/>`;
  const cu = (x1, x2, y) => `<path class="w-L1" style="stroke-width:5;stroke-linecap:butt" d="M${x1} ${y} H${x2}"/>`;
  let s = '';
  s += cell(0, 0, 'Doğru', (o, y) => cu(o + 93, o + 138, y) + ins(o + 14, o + 94, y), 'yalıtım ağza dayanır', true);
  s += cell(166, 0, 'Fazla soyulmuş', (o, y) => cu(o + 58, o + 138, y) + ins(o + 14, o + 62, y), 'çıplak bakır dışarıda', false);
  s += cell(332, 0, 'Az soyulmuş', (o, y) => cu(o + 124, o + 138, y) + ins(o + 14, o + 126, y), 'vida yalıtımı sıkıyor', false);
  s += cell(0, 112, 'Doğru: yüksüklü', (o, y) => `${ins(o + 14, o + 82, y)}<path class="hb-term" d="M${o + 80} ${y - 9} L${o + 94} ${y - 5} V${y + 5} L${o + 80} ${y + 9} Z"/><rect class="hb-term" x="${o + 94}" y="${y - 4}" width="44" height="8"/>`, 'çok telli uçta', true);
  s += cell(166, 112, 'Çentikli iletken', (o, y) => cu(o + 93, o + 138, y) + ins(o + 14, o + 82, y) + `<path class="w-L1" style="stroke-width:2" d="M${o + 82} ${y} H${o + 93}"/>` + arrow(o + 87, y + 26, o + 87, y + 4), 'buradan kırılır, ısınır', false);
  s += cell(332, 112, 'Dağılmış teller', (o, y) => ins(o + 14, o + 78, y) + [[-13, 86], [-4, 138], [0, 138], [5, 138], [16, 90]].map(([d, x]) => `<path class="w-L1" style="stroke-width:1.6" d="M${o + 78} ${y + d / 6} L${o + 90} ${y + d / 1.4} L${o + Math.max(x, 91)} ${y + d}"/>`).join(''), 'kesit düşer, yana değer', false);
  return svg(s, 500, 226);
}

function figEarth3() {
  const g = 80;
  let s = `<path class="sk-s" d="M10 ${g} H490"/>`;
  s += `<path class="hb-fill" d="M10 ${g} H490 V150 H10 Z"/>`;
  const stake = (x, l, lbl, a) => `<path class="sk-s" d="M${x} ${g - 8} V${g + 50}" style="stroke-width:3"/>${text(x, g + 66, l)}${small(a === 'start' ? x + 6 : x - 6, g - 14, lbl, a)}`;
  s += stake(40, 'E', 'ölçülen elektrot', 'start');
  s += stake(300, 'P', 'gerilim kazığı', 'end');
  s += stake(460, 'C', 'akım kazığı', 'end');
  s += box(170, 10, 70, 30) + small(205, 30, 'ölçer');
  s += wire('any', [[170, 30], [40, 30], [40, 72]]);
  s += wire('ctl', [[240, 25], [300, 25], [300, 72]]);
  s += wire('any', [[240, 35], [460, 35], [460, 72]]);
  s += `<path class="sk-s hb-dash" d="M40 ${g + 76} H460"/>`;
  s += small(250, g + 90, 'E–C mesafesi (d): elektrot boyunun en az birkaç katı');
  s += `<path class="sk-s hb-dash" d="M40 ${g + 98} H300"/>`;
  s += small(170, g + 112, 'E–P ≈ %62 · d (P\'yi %52 ve %72\'ye de kaydırıp tekrar ölç)');
  return svg(s, 500, 200);
}

function figInsulation() {
  let s = '';
  s += text(250, 16, 'Yalıtım direnci ölçümü (enerji kesik)');
  s += box(20, 40, 120, 130, 'Dağıtım panosu');
  s += mcb(50, 70) + small(66, 108, 'MCB', 'start');
  s += small(66, 120, 'kapalı', 'start');
  s += small(76, 72, 'ana şalter', 'start') + small(76, 84, 'AÇIK', 'start');
  s += wire('L1', [[50, 120], [50, 160], [140, 160]]);
  s += wire('L1', [[140, 160], [380, 160], [380, 128]]);
  s += wire('N', [[140, 175], [400, 175], [400, 128]]);
  s += wire('PE', [[140, 190], [440, 190], [440, 128]]);
  s += box(360, 80, 106, 48);
  s += small(413, 98, 'yükler ve');
  s += small(413, 110, 'elektronik sökük');
  s += dot(220, 160) + dot(220, 175) + dot(280, 190);
  s += wire('any', [[220, 160], [220, 175]]);
  s += small(220, 152, 'L-N köprü');
  s += wire('any', [[220, 175], [220, 228], [236, 228]]);
  s += wire('any', [[280, 190], [280, 228], [264, 228]]);
  s += `<circle class="sk-s" cx="250" cy="228" r="14"/><text x="250" y="232" text-anchor="middle" class="sk-m">MΩ</text>`;
  s += small(300, 244, '500 V DC', 'start');
  s += small(300, 256, 'iyi devre: > 1 MΩ', 'start');
  return svg(s, 480, 264);
}

export default {
  sections: [
    // ---------------------------------------------------------------- 1
    {
      id: 'el-aletleri',
      title: 'Temel el aletleri',
      blocks: [
        { p: 'Usta, aletinden tanınır. Kaliteli ve doğru seçilmiş alet işi hızlandırır, ama daha önemlisi işin **güvenli ve kalıcı** olmasını sağlar: doğru soyulmuş bir kablo ucu, doğru sıkılmış bir klemens, doğru sıkılmış bir pabuç yıllarca sorun çıkarmaz. Yanlış aletle yapılan bağlantı ise gevşer, ısınır ve bir gün yangın ya da arıza olarak geri döner. Bu bölümde çantanda bulunması gereken aletleri, nasıl seçileceklerini ve nasıl kullanılacaklarını, sonra da ölçü aletlerini anlatıyoruz.' },
        { h: 'Çantanın çekirdeği' },
        { p: 'Önce aletleri tanı: aşağıdaki resimlerde her aletin adına ve ucuna bak, sonra tablodan ne işe yaradığını oku.' },
        { gallery: 'el-aletleri' },
        { table: { head: ['Alet', 'Ne işe yarar', 'Seçim ipucu', 'Sık hata'], rows: [
          ['Yalıtkan tornavida seti (düz ve yıldız/PZ)', 'Klemens, sigorta, priz vidaları', '1000 V VDE işaretli; düz 2,5–3–4–5,5 mm; PZ1/PZ2; ince saplı klemens tornavidası', 'Yanlış uç: vida başını yalamak, kayınca yanlış klemense değmek'],
          ['Pense (kombine)', 'Tutma, bükme, ince kablo kesme', '1000 V yalıtımlı, 180–200 mm', 'Somun sıkmak için kullanmak (somun yalanır)'],
          ['Yan keski', 'Kablo ve kablo bağı kesme', 'Kesici ağzı kablo kesitine uygun; 160 mm yalıtımlı', 'Çelik tel ya da çivi kesip ağzı çentmek'],
          ['Kargaburun', 'Dar yerde tutma, göz (halka) bükme', 'Düz ve eğri uçlu; yalıtımlı', 'Kanırtma aleti gibi kullanıp ucu açmak'],
          ['Kablo soyucu / otomatik sıyırıcı', 'Damar yalıtımını iletkene zarar vermeden soyma', 'Kesit ayarlı ya da otomatik; 0,2–6 mm² aralığı', 'Bıçakla soyarken iletkeni çentmek'],
          ['Kablo dış kılıf sıyırıcı', 'NYM/NYY dış kılıfı soyma', 'Dönen bıçaklı, derinlik ayarlı', 'Damar yalıtımını da çizmek'],
          ['Kablo kesici (makas tipi)', 'Kalın kabloyu ezmeden kesme', 'Kesit kapasitesine göre; büyük kesitte cırcırlı', 'Yan keskiyle kalın kablo zorlamak'],
          ['Yüksük sıkma pensesi', 'Çok telli kablo ucuna yüksük sıkma', 'Kare ya da altıgen kesitli sıkma; cırcırlı', 'Pense ile ezmek'],
          ['Pabuç sıkma pensesi', 'Pabuçları kabloya sıkma', 'İzoleli ve izolesiz pabuç için ayrı çene; büyük kesitte hidrolik', 'Yanlış çene, yarım sıkma'],
          ['Tork tornavida / tork anahtarı', 'Klemensleri belirtilen torkla sıkma', 'N·m ayarlı, pano işinde şart', '"Elim ayarlı" diye göz kararı sıkmak'],
          ['Bıçak (elektrikçi bıçağı)', 'Kılıf açma, kesme', 'Sabit ya da kancalı ağızlı', 'Kendine doğru kesmek'],
        ] } },
        { h: 'Tornavida: en çok kullanılan, en çok hor kullanılan' },
        { p: 'Tornavidanın ucu vida başını **tam doldurmalı**. Küçük uç vidayı yalar, büyük uç oturmaz ve kayar. Pano içinde kayan bir tornavida yan klemense ya da baraya değerek ark yapabilir. Sigorta ve kaçak akım rölelerinde genellikle kombine (düz + PZ) vida başları vardır; bunlar için kombine uçlu (PZ/FL) tornavida en sağlam tutuşu verir.' },
        { list: ['Klemens vidalarını sıkarken tornavidayı vidayla **aynı eksende** tut; eğik tutarsan hem uç kayar hem tork azalır.', 'Klemens tornavidası (2,5–3,5 mm, ince saplı) priz ve anahtar klemensleri içindir; MCB için 5,5 mm ya da PZ2 gerekir.', 'Elektrik işinde düz tornavidayı keski ya da levye olarak kullanma; yalıtımı çatlar, ucu bozulur.', 'Gerilim kontrol kalemi olarak satılan "faz kalemi tornavida" ile vida sıkılmaz: ucu zayıftır, gövdesi kırılır.'] },
        { h: 'Pense, yan keski ve kargaburun' },
        { p: 'Bu üçlü, kabloyu kesmek, bükmek, tutmak ve yerleştirmek için kullanılır. Yalıtımlı modellerde sapta bir **parmak durdurucu** (çıkıntı) vardır: elin kayıp metal kısma ulaşmasını önler. Sapı tutarken elini durdurucunun gerisinde tut.' },
        { steps: ['Kabloyu keserken yan keskiyi kabloya **dik** tut; çapraz kesim iletken ucunu genişletir, klemense girmez.', 'Kesilen parçanın sıçramaması için ucu elinle tut ya da kesim yönünü yere çevir; özellikle sert bakır tel uçları göze sıçrar.', 'Priz ve anahtar klemenslerinde tek telli iletken düz sokulur; vidalı göz klemensinde (eski tip) göz kargaburunla **vidanın sıkma yönünde** (saat yönünde) bükülür.', 'Kalın kabloyu (6 mm² ve üstü) yan keskiyle değil kablo makasıyla kes; yan keskinin ağzı çentilir.'] },
        { box: 'tip', title: 'Aleti tanı', text: 'Yeni aldığın 1000 V yalıtımlı aletin üzerindeki işaretlere bak: çift üçgen sembolü, 1000 V yazısı, üretim yılı ve standart numarası (IEC/EN 60900). Yalıtımda iki renk katman varsa, iç renk göründüğü anda alet ömrünü doldurmuştur.' },
        { box: 'mistake', text: 'Pense ve yan keskiyi canlı devrede "yalıtımlı nasılsa" diye kullanmak. Yalıtımlı alet, kazara temasta ek bir güvenlik payı sağlar; canlı çalışma izni değildir. Gerilimsiz çalış.' },
      ],
    },
    // ---------------------------------------------------------------- 2
    {
      id: 'baglanti',
      title: 'Soyma, sıkma ve bağlantı malzemeleri',
      blocks: [
        { p: 'Elektrik arızalarının ve yangınlarının büyük bir kısmı kablonun ortasında değil, **uçlarında** olur: klemenste, pabuçta, ekte. Bağlantı noktası, iki metal yüzeyin birbirine ne kadar iyi bastırıldığına bağlı küçük bir dirençtir. Gevşek ya da kirli bağlantının direnci yükselir, akım geçtikçe ısınır (I²R), ısındıkça oksitlenir ve direnç daha da artar. Bu kısır döngüyü doğru soyma, doğru malzeme ve doğru tork kırar.' },
        { h: 'Doğru soyma' },
        { steps: ['Dış kılıfı, kılıf sıyırıcıyla ve damar yalıtımlarını çizmeden soy. Kılıf, buat ya da kutunun içine en az birkaç milimetre girmeli; damarlar dışarıda kılıfsız kalmamalı.', 'Damar yalıtımını, klemensin istediği uzunlukta soy. Klemens üzerinde ya da cihaz kutusunda genellikle bir **soyma uzunluğu** işareti (ör. 8–10 mm) bulunur. Fazla soyarsan bakır klemensin dışında çıplak kalır; az soyarsan yalıtım klemense sıkışır ve temas zayıflar.', 'Otomatik sıyırıcıyı kesitine göre ayarla. İletkende **çentik** olmamalı: çentik, iletkenin kesitini azaltır ve büküldüğünde o noktadan kırılır.', 'Çok telli kablonun tellerini dağıtma; bir tel bile dışarıda kalırsa yan klemense değebilir. Çok telli uçlara yüksük tak.'] },
        { fig: figWireEnds(), caption: 'Klemense giren uç. Üst sıra tek telli iletken: yalıtım klemens ağzına dayanır, bakır sonuna kadar girer. Alt sırada çok telli iletken yüksükle toplanır. Kırmızı zeminli dört hata, "çalışıyor" görünür ama yük altında ısınır.' },
        { table: { head: ['Şunu görürsen', 'Sebebi', 'Şunu yap'], rows: [
          ['Klemensin dışında çıplak bakır', 'Fazla soyma', 'Ucu kısalt, soyma boyunu klemensteki işarete göre ayarla'],
          ['Vida sıkı ama tel elle dönüyor', 'Yalıtım sıkışmış ya da tel vidanın yanından geçmiş', 'Sök, ucu yeniden soy, telin baskı plakasının **altına** girdiğini gör'],
          ['Klemens yanında yalıtım sararmış, sertleşmiş', 'Bağlantı uzun süre ısınmış', 'Kabloyu sağlam yalıtıma kadar kes; klemensi de değiştir, yükü ölç'],
          ['Sığmadığı için birkaç teli kesilmiş uç', 'Klemens kesite göre küçük', 'Büyük klemens ya da uygun pim pabuç kullan; tel kesmek kesiti düşürür'],
          ['Ucu lehimlenmiş (kalaylı) çok telli iletken', 'Eski alışkanlık', 'Lehim vida altında yavaşça akar ve gevşer: kes, yüksük tak'],
          ['Aynı vidada kalın ve ince iki tel', 'Klemens tasarrufu', 'İnce tel boşta kalır; ayrı klemens kullan ya da izin verilen eş kesitte ikiz yüksük tak'],
          ['Sıkılmış pabuçta tek ve yüzeysel iz', 'Yanlış çene, yarım sıkma', 'Pabucu kes at, doğru çeneyle yeniden sık, çekme testi yap'],
        ] } },
        { h: 'Yüksük (kablo ucu, ferrule)' },
        { p: 'Çok telli (esnek, H07V-K gibi) iletkenler vidalı klemense doğrudan sıkıldığında teller ezilir, dağılır ve zamanla gevşer. **Yüksük**, tellerin üzerine sıkılan ince bakır/kalaylı bir borudur; çoğunun plastik bir yaka kısmı vardır. Yüksük telleri bir arada tutar ve klemensin bastırdığı yüzeyi düzgünleştirir.' },
        { list: ['Yüksüğün kesiti kablo kesitiyle aynı olmalı (1,5 mm² kabloya 1,5 mm² yüksük). Yakaların renkleri üreticiye ve renk sistemine göre değişir; iki farklı renk sistemi yaygındır, bu yüzden **kesiti paketten oku**, renge güvenme.', 'Yüksüğün metal boyu klemensin derinliğine uygun seçilir (ör. 8 mm, 10 mm, 12 mm).', 'Yüksük sıkma pensesi kare ya da altıgen kesitli sıkar; pense ile ezilen yüksük düzgün oturmaz.', 'Bir yüksüğe iki kablo girecekse **ikiz yüksük** kullanılır.', 'Tek telli (som, H07V-U) iletkene yüksük takılmaz.', 'Yaylı (push-in) klemenslerde çok telli iletkenle yüksük kullanmak hem takmayı kolaylaştırır hem teller dağılmaz.'] },
        { h: 'Pabuç tipleri' },
        { table: { head: ['Pabuç tipi', 'Kullanım yeri', 'Not'], rows: [
          ['Halka (göz) pabuç', 'Cıvatalı bağlantılar: bara, topraklama barası, motor klemensi', 'Cıvata gevşese bile kablo düşmez; en güvenli tip'],
          ['Çatal pabuç', 'Vidayı tamamen sökmeden takılacak klemensler', 'Gevşerse kayabilir; titreşimli yerde halka tercih edilir'],
          ['Pin (iğne) pabuç', 'Klemens deliği dar, kablo kalın olduğunda', 'Klemensin kabul ettiği boyut kontrol edilir'],
          ['Düz (bıçak) ve dişi geçmeli pabuç', 'Cihaz içi bağlantılar, termostat, kombi', 'Sökülebilir bağlantı; sıkıca oturmalı'],
          ['Bakır boru pabuç (izolesiz)', '16 mm² ve üstü güç kabloları', 'Hidrolik pense ile altıgen sıkılır; üstüne makaron'],
          ['Bimetal (Al-Cu) pabuç', 'Alüminyum kablonun bakır baraya bağlanması', 'Galvanik korozyonu önler; alüminyumda özel dikkat'],
          ['İzoleli pabuçlar', 'Küçük kesit, renkli yaka', 'Yaka rengi kesit aralığını gösterir (kırmızı/mavi/sarı aralıkları yaygın)'],
        ] } },
        { steps: ['Pabucun hem kablo kesitine hem cıvata çapına (M5, M6, M8...) uyduğunu kontrol et.', 'Kabloyu pabucun boru kısmının sonuna kadar soy ve tam sok; bakır pabuç ağzından taşmasın ama içeride boşluk da kalmasın.', 'Doğru çeneyle sık; cırcırlı pense tam sıkmadan açılmaz, bu yüzden tercih edilir.', 'Çekme testi: sıktıktan sonra kabloyu elinle sertçe çek; oynuyorsa kes, yeniden yap.', 'Büyük kesitlerde sıkılan bölgenin üzerine ısıyla daralan makaron geçir; faz renklerini makaronla işaretleyebilirsin.'] },
        { h: 'Klemens tipleri' },
        { list: ['**Vidalı klemens:** En yaygın tip. Doğru torkla sıkılmalı, belirli aralıklarla kontrol edilmeli. Tek ve çok telli iletken kabul eder (çok telliye yüksük).', '**Yaylı (push-in) klemens:** İletken ittirilince yay sıkıştırır. Hızlıdır, titreşimde gevşemez. Tek telli ve yüksüklü iletken doğrudan itilir; çok telli yüksüksüz iletken için açma butonuna basılır.', '**Kollu (kaldıraçlı) bağlantı klemensi:** Buatta ek yapmak için kullanılan, kolunu kaldırıp iletkeni sokup kolu kapattığın klemens. Tek ve çok telliyi birlikte bağlar; akım değeri gövdesinde yazar.', '**Ray tipi sıra klemensi:** Pano ve kumanda panolarında DIN rayına takılan, numaralanabilen klemens; faz, nötr (mavi) ve toprak (yeşil-sarı, raya temaslı) tipleri vardır.', '**Buat klemensi (vidalı porselen ya da plastik gövdeli):** Eski ve yeni tesisatta yaygın; vidası iyi sıkılmalı, tek klemense sığmayacak kadar çok iletken konmamalı.'] },
        { box: 'mistake', title: 'Bükerek ek (bant ekleme)', text: 'İki kabloyu birbirine büküp üzerine izole bant sarmak kalıcı bir ek **değildir**. Temas yüzeyi küçüktür, zamanla gevşer ve ısınır; bant da ısıyla açılır. Ekler buat içinde, uygun klemensle yapılır.' },
        { h: 'Tork: "sıkı" ne kadar sıkıdır?' },
        { p: 'Az sıkılan klemens gevşek bağlantı demektir; fazla sıkılan klemens ise iletkeni ezer, vidayı ya da klemensin gövdesini çatlatır ve bu da zamanla gevşemeye yol açar. Üreticiler her klemens için sıkma torkunu verir (cihazın üzerinde ya da kataloğunda N·m olarak); örneğin birçok modüler sigortada birkaç N·m mertebesindedir. Bu değeri **tork tornavidası** ile uygula; tipik değerler **Dağıtım panosu** bölümündeki tork tablosunda. Pano teslim ederken tork kontrolü yapıldığını not etmek iyi bir alışkanlıktır.' },
        { checklist: { id: 'aletler-uc-baglanti', title: 'Klemensi kapatmadan önce', items: [
          'Kesit, klemensin yazılı kesit aralığında',
          'Soyma boyu klemensteki işarete uygun, dışarıda çıplak bakır yok',
          'İletkende çentik, eksik ya da dağılmış tel yok',
          'Çok telli uçta doğru kesitte yüksük var, lehim yok',
          'Bir klemense izin verilenden fazla iletken konmadı',
          'Vida üreticinin torkuyla sıkıldı',
          'Her tel tek tek çekildi, hiçbiri oynamıyor',
          'Kılıf kutunun içine giriyor, damar keskin kenara değmiyor',
        ] } },
        { h: 'İzole bant ve makaron' },
        { list: ['**İzole bant:** Geçici yalıtım, renk işaretleme (ör. siyah damarı faz olarak kullanıyorsan uçlarına kahverengi bant), kablo demetini toparlama. Kalıcı ek yalıtımı için tek başına kullanılmaz.', '**Isıyla daralan makaron:** Pabuç ve ek yalıtımı, renk işareti. Isı tabancasıyla eşit ısıt; çakmak alevi makaronu yakar, kabloyu bozar.', '**Etiket ve kablo işaretleyici:** Pano içinde her kablonun ucunda devre numarası olmalı; arıza aramada saatler kazandırır.'] },
        { box: 'warn', text: 'Alüminyum iletkenlerle çalışırken bakır için yapılmış klemens ve pabuç kullanma. Alüminyum zamanla akar (sürünme), oksit tabakası yalıtkandır ve bakırla doğrudan temas galvanik korozyon yapar. Alüminyum uyumlu (Al/Cu) işaretli malzeme ve gerektiğinde oksit önleyici macun kullanılır.' },
      ],
    },
    // ---------------------------------------------------------------- 3
    {
      id: 'delme-montaj',
      title: 'Delme, kanal açma ve montaj aletleri',
      blocks: [
        { p: 'Yeni tesisatın büyük bir kısmı kablo bağlamak değil, **yol açmak**tır: duvarda kanal, tavanda delik, buat yuvası, boru tespiti. Bu işler toz, gürültü ve titreşim üretir; aynı zamanda duvarın içindeki mevcut kablolar, su ve gaz boruları için de risk taşır.' },
        { table: { head: ['Alet', 'Kullanım', 'Güvenlik ve ipucu'], rows: [
          ['Kırıcı-delici (SDS tipi)', 'Betonda delik, küçük kırma işleri', 'Darbe modu yalnız beton/tuğlada; seramikte darbesiz başla'],
          ['Darbeli matkap / vidalama', 'Ahşap, metal, dübel delikleri, vidalama', 'Şarjlı modeller şantiyede kablo derdini azaltır'],
          ['Duvar kanal açma makinesi', 'Sıva altı boru kanalı (iki paralel disk)', 'Toz emiciye bağla; FFP2/FFP3 maske ve gözlük şart'],
          ['Buat frezesi (panç)', 'Kasa ve buat yuvası açma', 'Merkez matkabı ile başla, kırıcıyı düşük devirde kullan'],
          ['Elmas disk ve taşlama', 'Kesim, kanal düzeltme', 'Koruyucusu sökülmüş taşlamayı kullanma'],
          ['Kablo çekme teli (kılavuz yay)', 'Boru içinden kablo çekme', 'Ucuna kabloyu kademeli bağla, bantla sarıp sivriltme'],
          ['Su terazisi', 'Priz, anahtar, pano yataylığı', 'Kısa (cep) terazi kutu için, uzun terazi pano için'],
          ['Çizgi lazeri', 'Priz yüksekliklerini ve kanal hatlarını işaretleme', 'Lazere doğrudan bakma; dış mekânda zor görünür'],
          ['Duvar tarayıcı / kablo dedektörü', 'Delmeden önce kablo, boru ve metal arama', 'Kesin sonuç vermez; şüphede delme yerini kaydır'],
        ] } },
        { h: 'Delmeden önce' },
        { steps: ['Delik ya da kanal açacağın yerin üst ve altındaki priz ve anahtarların hizasına bak: sıva altı kablolar genellikle bu cihazlardan dikey ya da yatay hatlarla gider.', 'Duvar tarayıcıyla bölgeyi tara; tavanda ve döşemede mevcut boruları, kombi ve tesisat şaftı güzergâhlarını düşün.', 'Tesisatı bilmiyorsan, o bölgeyi besleyen linyeleri **kapat**: kablo delersen en azından çarpılmazsın.', 'Toz için ortamı hazırla: mobilyaları ört, kanal açma makinesini toz emiciye bağla.', 'Gözlük, maske, kulaklık tak; uzun saçı topla, bol giysi giyme (dönen uca dolanır).'] },
        { h: 'Kanal açma ve buat yuvası' },
        { p: 'Kanal açma makinesi aynı anda iki paralel kesim yapar; aradaki şerit keski ya da kırıcıyla temizlenir. Kanal derinliği borunun üzerinde sıva payı kalacak kadar olmalı. Taşıyıcı duvarlarda ve betonarme elemanlarda (kolon, kiriş, perde) **yatay ve derin kanal açma**; yapının taşıyıcılığına zarar verebilir. Kanal güzergâhı genellikle dikey ya da yatay olmalı, çapraz kanal ileride delik açacak kişiyi yanıltır (bkz. **Konut iç tesisatı**).' },
        { steps: ['Buat ya da kasa yerini terazi/lazerle işaretle.', 'Buat frezesini merkez matkabıyla yerleştir, önce sığ bir iz aç, sonra tam derinliğe in.', 'Kalan çekirdeği keskiyle kır, yuvayı temizle.', 'Kasayı alçı ile yerleştirirken ön yüzü bitmiş duvar yüzeyiyle aynı hizada (sıva payı dahil) ve terazide olsun.'] },
        { h: 'Kablo çekme' },
        { steps: ['Boru güzergâhı tamamlanmadan ve sıva yapılmadan önce boruların açık olduğunu çekme teliyle dene.', 'Teli borunun bir ucundan itip diğer ucundan çıkar.', 'Kablo uçlarını kademeli soy (her damar farklı boyda), telin halkasından geçirip geri kıvır ve üzerini bantla sararak **sivri ve ince** bir uç yap.', 'Bir kişi iter, bir kişi çeker; kabloyu bükmeden, makaradan döndürerek ver.', 'Kayganlaştırıcı jel kullanabilirsin; yağ ya da sabun kullanma (yalıtıma zarar verebilir).', 'Boruya sığmayacak kadar kablo çekmeye zorlama; boru doluluk oranları **Konut iç tesisatı** bölümünde.'] },
        { box: 'warn', title: 'Toz ve gürültü', text: 'Beton ve sıva tozu kristal silika içerir; uzun vadede akciğerde kalıcı hasar yapar. Kuru kesimde toz emicisiz çalışma, maskesiz kalma. Kırıcı gürültüsü de işitme kaybının en yaygın nedenlerinden biridir.' },
        { box: 'tip', text: 'Delmeden önce telefonunla duvarın fotoğrafını çek ve kablo güzergâhlarını işaretle; iş bitince tesisatın "gerçek" haritası elinde olur. Müşteriye teslim dosyasına koymak da iyi bir hizmettir.' },
      ],
    },
    // ---------------------------------------------------------------- 4
    {
      id: 'gerilim-test',
      title: 'Faz kalemi ve gerilim test cihazı',
      blocks: [
        { p: 'Ölçü aletleri iki gruba ayrılır: **kontrol** aletleri (gerilim var mı, yok mu?) ve **ölçme** aletleri (kaç volt, kaç amper, kaç ohm?). İlk gruptaki en eski alet faz kalemi, en güvenilir olanı iki kutuplu gerilim test cihazıdır.' },
        { gallery: 'olcu-aletleri' },
        { h: 'Hangi soruya hangi alet?' },
        { table: { head: ['Sorun ya da soru', 'Doğru alet', 'Neden başkası değil'], rows: [
          ['Bu hat gerçekten ölü mü?', 'İki kutuplu gerilim test cihazı', 'Faz kalemi yanmayabilir, multimetre yanlış kademede olabilir'],
          ['Bu linye kaç amper çekiyor?', 'True RMS pens ampermetre', 'Multimetreyi seri bağlamak devreyi açtırır, ark riski taşır'],
          ['RCD arada bir atıyor, suçlu hangi linye?', 'mA çözünürlüklü kaçak akım pensi, sonra yalıtım ölçer', 'Normal pens birkaç mA\'i göremez'],
          ['Isıtıcının rezistansı kopuk mu?', 'Multimetre, Ω kademesi (enerji kesik, bir ucu ayrık)', 'Gerilim ölçümü yalnız beslemeyi gösterir'],
          ['Bu prizi hangi sigorta besliyor?', 'Sigorta bulucu (verici-alıcı)', 'Sigortaları tek tek indirip denemek çalışan cihazlara zarar verebilir'],
          ['Toprak hattı sağlam mı?', '200 mA süreklilik ölçer', 'Multimetrenin sesi tek telle bile öter'],
          ['Kablonun yalıtımı bozulmuş mu?', 'Yalıtım ölçer, 500 V DC', 'Multimetre birkaç voltla ölçer, zayıf yalıtımı sağlam gösterir'],
          ['Pano klemensi ısınıyor mu?', 'Termal kamera, yük altında', 'Elle yoklamak hem tehlikeli hem yanıltıcıdır'],
          ['Gerilim gün içinde oynuyor mu?', 'Kaydedici ya da MIN/MAX işlevi', 'Tek ölçüm yalnız o anı gösterir'],
        ] } },
        { h: 'Faz kalemi neden güvenilmez?' },
        { p: 'Faz kalemi (neon lambalı tornavida) bir ucuyla faza değdiğinde, akım neon lambasından, yüksek değerli bir dirençten ve **senin vücudundan** toprağa geçer; bu çok küçük akım lambayı yakar. Lambanın yanması tamamen senin toprağa olan bağlantına bağlıdır.' },
        { list: ['Kalın tabanlı ayakkabıyla, ahşap merdivende ya da yalıtkan zeminde durursan faz olduğu hâlde **yanmayabilir**.', 'Güneşli ortamda neonun ışığı görünmez.', 'Nötrde gerilim (kopuk nötr, ters bağlı devre) varsa çoğu zaman göstermez ya da yanıltıcı gösterir.', 'Faz-faz gerilimini (400 V) ve DC gerilimi ölçemez.', 'İçindeki direnç bozulursa (kırık kalem, nem) kullanan kişi doğrudan faza bağlanabilir.', 'Ucu ince ve zayıftır; vida sıkmak için kullanıldığında kırılır.'] },
        { p: 'Temassız gerilim dedektörleri (kalem tipi, kabloya yaklaştırınca öten) da aynı ilkeyle çalışır ve aynı zaaflara sahiptir: ekranlı kabloda, metal boru içindeki kabloda ya da düşük pilde uyarmaz; yan kablodaki gerilimi algılayıp yanlış alarm verebilir. Kablo izlemek ve hızlı fikir edinmek için faydalıdırlar, **gerilim yokluğu kontrolü için değil**.' },
        { box: 'mistake', text: '"Faz kalemi yanmıyor, demek ki boş." Bu cümle, elektrikçilikte en çok can almış cümlelerden biridir. Gerilim yokluğu, iki kutuplu test cihazıyla ve dene-ölç-dene yöntemiyle doğrulanır (bkz. **İş güvenliği ve ilk yardım**).' },
        { h: 'İki kutuplu gerilim test cihazı' },
        { p: 'İki probu olan, iki iletken arasındaki gerilimi doğrudan gösteren cihazdır (TS EN 61243-3 kapsamında). Kendi pili olmasa bile belirli bir gerilimin üstünde LED\'leriyle gerilimi gösteren modeller vardır; bu, pil bittiğinde de "gerilim var" uyarısının çalışmasını sağlar. Çoğunda ayrıca titreşim, sesli uyarı, faz sırası, süreklilik ve RCD tetikleme (iki probla faz-toprak arasına küçük yük bağlayarak) işlevleri bulunur.' },
        { list: ['**Neden tercih edilir:** Senin vücudunu devreye katmaz, iki iletken arasındaki gerilimi doğrudan ölçer; düşük iç direnci sayesinde kapasitif "hayalet" gerilimleri bastırır.', '**Prob uçları:** Kısa (açık metal ucu 4 mm civarı) uç koruyuculu kullan; prize girecek uzun uç gerekiyorsa yalnız priz için tak, sonra çıkar.', '**CAT sınıfı:** Pano ve sayaç yakınında CAT III/CAT IV etiketli olmalı.', '**Pil:** Pil uyarısı çıktıysa değiştir; düşük pilde bazı işlevler güvenilmez olur.'] },
        { h: 'Test cihazı ile kullanım' },
        { steps: ['Cihazı bilinen canlı bir prizde dene (L-N: 230 V civarı görmelisin).', 'Ölçmek istediğin noktada L-N, L-PE ve N-PE çiftlerini sırayla ölç.', 'Üç fazlı devrede her iki faz arasını (400 V civarı) ve her faz-nötr arasını (230 V civarı) ölç.', 'Cihazı yine bilinen kaynakta dene.', 'Ölçüm sonuçlarını yüksek sesle söyle; şüpheli bir değer (ör. N-PE arasında 30–50 V) varsa nedenini araştırmadan işe başlama.'] },
        { box: 'note', title: 'N-PE arasında gerilim', text: 'Sağlam bir TN tesisatta N-PE arası birkaç volttan fazla olmamalıdır (yük akımının nötrde yarattığı gerilim düşümü). Onlarca volt görüyorsan nötr kopukluğu, gevşek nötr bağlantısı ya da yanlış bağlantı olabilir. Bu bir arıza işaretidir (bkz. **Arıza bulma ve onarım**).' },
      ],
    },
    // ---------------------------------------------------------------- 5
    {
      id: 'multimetre',
      title: 'Dijital multimetre',
      blocks: [
        { p: 'Multimetre; gerilim, akım, direnç, süreklilik ve diyot gibi temel büyüklükleri ölçen çok işlevli bir alettir. Elektrikçinin günlük ölçü aleti budur; ama yanlış kademe ya da yanlış girişte kullanıldığında en tehlikeli alet de olabilir.' },
        { table: { head: ['İşlev', 'Sembol', 'Bağlantı', 'Tipik saha kullanımı'], rows: [
          ['AC gerilim', 'V~', 'Paralel; COM ve V girişleri', 'Priz, pano, cihaz besleme gerilimi'],
          ['DC gerilim', 'V⎓', 'Paralel; kırmızı +, siyah −', 'Akü, güneş paneli, adaptör, kumanda 24 V DC'],
          ['Direnç', 'Ω', 'Enerji kesik, elemanın uçlarına', 'Isıtıcı rezistans, motor sargısı, bobin'],
          ['Süreklilik', 'sesli sembol', 'Enerji kesik', 'Kablo kopuk mu, hangi uç hangi uca gidiyor'],
          ['Diyot', 'diyot sembolü', 'Enerji kesik', 'Doğrultucu, LED, serbest geçiş diyodu'],
          ['AC/DC akım', 'A~ / A⎓', 'Seri; COM ve A (ya da mA) girişleri', 'Küçük kumanda akımları, sensörler (yük akımına pens tercih)'],
          ['Frekans', 'Hz', 'Paralel', 'Jeneratör, inverter çıkışı'],
          ['Düşük empedans gerilim (LoZ)', 'LoZ', 'Paralel', 'Hayalet gerilimi gerçek gerilimden ayırmak'],
        ] } },
        { fig: figMeterConn(), caption: 'Solda gerilim ölçümü: ölçer yüke **paralel** bağlanır, devre açılmaz. Sağda akım ölçümü: devre açılır ve ölçer **seri** girer; tüm yük akımı ölçerin içinden geçer. Bu yüzden akım ölçümünde ölçerin girişindeki sigorta hayati önemdedir.' },
        { h: 'Gerilim ölçümü' },
        { steps: ['Döner anahtarı V~ (AC) ya da V⎓ (DC) konumuna getir. Cihazda otomatik kademe yoksa beklediğin değerden büyük kademeyle başla.', 'Siyah ucu COM, kırmızı ucu V girişine tak. **A girişinde uç olmadığını kontrol et.**', 'Önce siyah ucu (nötr ya da toprak tarafına), sonra kırmızı ucu (faz tarafına) değdir; sökerken önce kırmızıyı kaldır.', 'Değeri oku; beklenmedik bir değer görürsen ölçüm noktasını ve kademeyi tekrar kontrol et.'] },
        { h: 'Hayalet gerilim ve LoZ' },
        { p: 'Sayısal multimetrelerin gerilim girişi çok yüksek dirençlidir (tipik 10 MΩ). Bu, ölçtüğün devreyi etkilememek için iyidir; ama açık uçlu bir kablo yanından geçen canlı kablodan kapasitif olarak "gerilim kaparsa", multimetre bu zayıf gerilimi de gösterir (ör. 80–150 V). Buna **hayalet gerilim** denir. LoZ (düşük empedans) kademesi girişe birkaç kiloohm\'luk yük koyar: hayalet gerilim çöker, gerçek gerilim kalır. İki kutuplu test cihazları da düşük empedanslı oldukları için hayalet gerilimi büyük ölçüde göstermez.' },
        { h: 'Direnç, süreklilik ve diyot' },
        { list: ['Bu ölçümler **yalnız enerji kesikken** yapılır. Multimetre kendi pilinden küçük bir akım gönderir; devrede gerilim varsa sonuç yanlış olur ve cihazın koruması zorlanır.', 'Ölçtüğün eleman devrede başka elemanlara paralel bağlıysa, okuduğun değer paralel eşdeğerdir. Doğru değer için elemanın bir ucunu ayır.', 'Prob uçlarını önce birbirine değdir: okunan küçük direnç (ör. 0,2–0,5 Ω) uç kablolarının direncidir; düşük dirençli ölçümlerde bunu çıkar (çoğu cihazda REL/Δ tuşu var).', 'Süreklilik testi uzun kablo hattının kopuk olup olmadığını bulmak için hızlıdır; ama süreklilik "bağlantı iyi" demek değildir. Gevşek ama değen bir bağlantı da öter. PE iletkeni sürekliliği için düşük dirençli ölçüm (200 mA test akımlı) yapan tesisat test cihazı kullanılır.'] },
        { h: 'Akım ölçümü ve sigorta' },
        { p: 'Akım ölçmek için devreyi açar, multimetreyi araya seri bağlarsın. Akım girişinin iç direnci çok küçüktür (bir şönt direnci). Bu yüzden akım girişine takılı problarla bir prize ya da iki faza dokunursan, ölçer **kısa devre** olur. Cihazın içindeki yüksek kesme kapasiteli özel sigorta bu durumda açarak seni korur; ucuz cihazlarda bu sigorta ya yoktur ya da yetersizdir ve sonuç ark patlamasıdır.' },
        { example: { title: 'Akım girişinde prize dokunmak', q: `Multimetrenin 10 A girişinin iç direnci yaklaşık ${fmt(R_SHUNT, 2)} Ω olsun. Uçlar bu girişteyken 230 V prize dokunulursa (kablo ve şebeke empedansı ihmal edilirse) teorik akım ne olur?`, given: [`U = 230 V`, `R<sub>şönt</sub> ≈ ${fmt(R_SHUNT, 2)} Ω`], steps: [`I = U / R = 230 / ${fmt(R_SHUNT, 2)} = ${fmt(I_SC, 0)} A (teorik üst sınır).`, `Gerçekte şebeke, kablo ve prob uçlarının empedansı akımı yüzlerce ile birkaç bin amper arasında sınırlar; yine de bu, ölçerin içinde ve prob uçlarında ark ve patlama için fazlasıyla yeterlidir.`, `Bu yüzden akım girişinin sigortası yüksek kesme kapasiteli (HRC) olmalı ve ölçerin CAT sınıfı kullanılan yere uymalıdır. Sigortayı sıradan cam sigortayla değiştirme.`], result: `Teorik olarak ${fmt(I_SC / 1000, 0)} kA mertebesi; pratikte yine kA mertebesinde ark. Akım ölçümünden sonra probu hemen V girişine geri tak.` } },
        { box: 'tip', text: 'Yük akımını (priz, linye, motor) ölçmek için multimetreyi seri bağlamak yerine **pens ampermetre** kullan. Devreyi açmazsın, ark riski yoktur. Multimetrenin akım girişini yalnız miliamper mertebesindeki kumanda ve sensör akımları için kullan.' },
        { h: 'True RMS nedir?' },
        { p: 'Alternatif akımın "etkin" (RMS) değeri, aynı ısıyı üreten doğru akım değeridir. Basit (ortalama duyarlı) multimetreler sinyalin ortalamasını ölçer ve sinüs için geçerli bir katsayıyla (yaklaşık 1,11) çarparak RMS gösterir. Sinyal saf sinüs ise sonuç doğrudur. Ama bugün şebekedeki akımların çoğu sinüs değildir: LED sürücüleri, bilgisayar adaptörleri, inverterli klimalar, frekans çeviriciler dalga biçimini bozar. Bu durumda ortalama duyarlı ölçer **yanlış** gösterir. **True RMS** ölçer, dalga biçiminden bağımsız olarak gerçek etkin değeri hesaplar.' },
        { example: { title: 'Kare dalgada ölçüm hatası', q: `Tepe değeri ±${SQ} V olan bir kare dalgayı ortalama duyarlı (sinüse kalibre) ve True RMS iki ölçerle ölçüyorsun. Her biri ne gösterir?`, given: [`Kare dalga ±${SQ} V`, `Sinüs biçim katsayısı ≈ ${fmt(FF, 3)}`], steps: [`Kare dalganın gerçek etkin değeri tepe değerine eşittir: **${SQ} V** (True RMS bunu gösterir).`, `Doğrultulmuş ortalama değeri de ${SQ} V\'tur. Ortalama duyarlı ölçer bunu ${fmt(FF, 3)} ile çarpar: ${SQ} × ${fmt(FF, 3)} = **${fmt(SQ_AVG_READ, 2)} V**.`, `Hata: (${fmt(SQ_AVG_READ, 2)} / ${SQ} − 1) × 100 ≈ %${fmt(SQ_ERR, 0)}. Sivri (tepeli) akım dalgalarında (LED sürücü, adaptör) hata ters yönde ve çok daha büyük olabilir: ortalama duyarlı ölçer akımı olduğundan **düşük** gösterir.`], result: `True RMS ${SQ} V, ortalama duyarlı ölçer ${fmt(SQ_AVG_READ, 2)} V. Bozuk dalga biçimli tesislerde True RMS ölçer kullan.` } },
        { box: 'mistake', text: 'Direnç ya da süreklilik kademesindeyken canlı devreye dokunmak. Kaliteli cihazlar bunu bir ölçüde tolere eder, ucuz cihazlar yanar. Her ölçümden önce: kademe doğru mu, uçlar doğru girişte mi?' },
      ],
    },
    // ---------------------------------------------------------------- 6
    {
      id: 'pens',
      title: 'Pens ampermetre',
      blocks: [
        { p: 'Pens ampermetre (pensampermetre), çenesini bir iletkenin etrafına kapatarak akımı devreyi açmadan ölçer. AC akımda çene bir akım transformatörü gibi çalışır; AC/DC pensler ise Hall etkili sensör kullanır ve DC akımı (güneş paneli, akü, araç) da ölçebilir. Çoğu pensin içinde ayrıca bir multimetre (gerilim, direnç, süreklilik) bulunur.' },
        { fig: figClamp(), caption: 'Pens çenesine **yalnız bir iletken** alınır. Faz ve nötr birlikte alınırsa gidiş ve dönüş akımları birbirini götürür ve pens sıfıra yakın gösterir. Bu özellik, hassas kaçak akım pensinde bilerek kullanılır: L ve N (üç fazda tüm fazlar ve N) birlikte alındığında okunan değer, toprağa kaçan akımdır.' },
        { h: 'Doğru kullanım' },
        { steps: ['Kademeyi A~ (ya da A⎓) konumuna getir. DC ölçümden önce çene boşken sıfırla (DC zero).', 'Ölçeceğin linyede kablonun dış kılıfını değil, **tek bir damarı** çeneye al. Pano içinde sigortanın çıkışındaki faz iletkeni en uygun yerdir.', 'İletkeni çenenin ortasında tut, çenenin tamamen kapandığından emin ol (arasına kablo ya da kir girmesin).', 'Küçük akımlarda (ör. 0,5 A altı) çözünürlüğü artırmak için iletkeni çeneden birkaç tur geçirebilirsin; okunan değeri tur sayısına böl.', 'Motorların kalkış akımı için "inrush" işlevini, dalgalanan akım için MIN/MAX işlevini kullan.'] },
        { box: 'warn', text: 'Pens ampermetre çıplak iletkenle temas gerektirmez ama çene ile canlı baralar arasında çalışırken yine de dikkat ister. Çenenin ucu dar yerde iki baraya değebilir; yalıtımsız baralarda ve sayaç öncesinde ölçüm yapma, CAT sınıfına uy.' },
        { h: 'Akımdan güce' },
        { p: 'Pensle ölçtüğün akım ve multimetreyle ölçtüğün gerilim, cihazın gücünü kabaca hesaplamana izin verir. Ama sadece U·I çarpımı **görünür güçtür** (VA); gerçek (aktif) gücü bulmak için güç katsayısı (cos φ) gerekir. Bunu bilmiyorsan cihazın etiketinden al ya da güç ölçen bir pens kullan (bkz. **Sahada temel elektrik**).' },
        { example: { title: 'Tek fazda güç', q: `Bir mutfak linyesinde pensle ${fmt(P1_I, 1)} A ölçüyorsun, gerilim ${P1_U} V, yüklerin ortalama güç katsayısını ${fmt(P1_PF, 2)} kabul et. Linyenin çektiği aktif güç nedir?`, given: [`U = ${P1_U} V`, `I = ${fmt(P1_I, 1)} A`, `cos φ = ${fmt(P1_PF, 2)}`], steps: [`Görünür güç: S = U · I = ${P1_U} · ${fmt(P1_I, 1)} = ${fmt(P1_U * P1_I, 0)} VA.`, `Aktif güç: P = U · I · cos φ = ${fmt(P1_U * P1_I, 0)} · ${fmt(P1_PF, 2)} ≈ **${fmt(P1, 0)} W**.`], result: `Yaklaşık ${fmt(P1 / 1000, 2)} kW. Bir saat bu yükle çalışırsa yaklaşık ${fmt(P1 / 1000, 2)} kWh enerji tüketir.` } },
        { example: { title: 'Üç fazlı motorda güç', q: `${P3_U} V üç fazlı bir motorun her fazında pensle ${P3_I} A ölçüyorsun (fazlar dengeli). Motor etiketinde cos φ = ${fmt(P3_PF, 2)}. Şebekeden çekilen aktif güç nedir?`, given: [`U = ${P3_U} V (faz-faz)`, `I = ${P3_I} A`, `cos φ = ${fmt(P3_PF, 2)}`], steps: [`Görünür güç: S = √3 · U · I = 1,732 · ${P3_U} · ${P3_I} ≈ ${fmt(P3_S, 0)} VA.`, `Aktif güç: P = S · cos φ ≈ ${fmt(P3_S, 0)} · ${fmt(P3_PF, 2)} ≈ **${fmt(P3, 0)} W**.`, `Bu, şebekeden çekilen elektriksel güçtür; motorun milinden verdiği mekanik güç (etiket gücü) verim kadar daha düşüktür.`], result: `Yaklaşık ${fmt(P3 / 1000, 1)} kW elektriksel giriş gücü.` } },
        { calc: {
          title: 'Pens okumasından güce',
          inputs: [
            { k: 'i', label: 'Pensin gösterdiği', unit: 'A', v: 8.4 },
            { k: 'n', label: 'Çeneden geçen tur sayısı', unit: 'tur', v: 1 },
            { k: 's', label: 'Sistem', v: 1, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V (dengeli)']] },
            { k: 'pf', label: 'cos φ', unit: '', v: 0.95 },
            { k: 'in', label: 'Linyenin sigortası', v: 16, options: [[6, '6 A'], [10, '10 A'], [16, '16 A'], [20, '20 A'], [25, '25 A'], [32, '32 A'], [40, '40 A'], [63, '63 A']] },
          ],
          out: ({ i, n, s, pf, in: In }) => {
            if (!(i >= 0) || !(n >= 1) || !(pf > 0 && pf <= 1)) return 'Akım sıfır ya da büyük, tur sayısı en az 1, cos φ 0 ile 1 arasında olmalı.';
            const I = i / n;
            const SVA = (s === 3 ? Math.sqrt(3) * 400 : 230) * I;
            const yuk = (I / In) * 100;
            const yorum = yuk > 100 ? 'Sigorta aşırı yükte: bir süre sonra açar. Yükü böl.' : yuk > 80 ? 'Yük sürekliyse sınırda: sıcak panoda yan yana sigortalar daha düşük akımda açar.' : 'Sigorta rahat.';
            return `Gerçek akım **${fmt(I, 2)} A**. Görünür güç ${fmt(SVA, 0)} VA, aktif güç **${fmt(SVA * pf, 0)} W**.\nSigorta yüklenmesi %${fmt(yuk, 0)}: ${yorum}`;
          },
        } },
        { h: 'Kaçak akım pensi' },
        { p: 'Hassas (kaçak akım) pensler miliamper, hatta mikroamper çözünürlüğündedir. L ve N birlikte çeneye alındığında, normal bir devrede sonuç sıfıra yakındır; toprağa kaçan akım varsa bu fark görünür. Böylece "kaçak akım rölesi neden ara sıra atıyor?" sorusunu devreyi bozmadan araştırabilirsin: her linyenin L+N\'sini sırayla ölçer, kaçağı en yüksek olanı bulursun. PE iletkenini tek başına çeneye alarak da toprağa akan toplam akımı görebilirsin.' },
        { list: ['Birçok elektronik cihaz (bilgisayar, televizyon, inverter) filtre kondansatörleri yüzünden normalde de küçük bir kaçak akım akıtır; bunların toplamı RCD\'nin açma eşiğine yaklaşabilir. Bir linyede çok sayıda elektronik cihaz varsa bu birikimli kaçak hesaba katılır.', 'Ölçümü yük açıkken ve kapalıyken tekrarla; arızalı cihazı bulmak için cihazları tek tek devreden çıkar.', 'Normal pensle (amper çözünürlüklü) kaçak akım ölçülmez; okunan değer gürültü seviyesindedir.'] },
        { h: 'Kaçak avı: suçlu linyeyi panoda bul' },
        { steps: [
          'RCD çıkışındaki L ve N\'yi birlikte çeneye al: toplam sürekli kaçağı oku.',
          'Aynı ölçümü her linyenin L+N çiftinde tekrarla ve deftere yaz. Bu ölçüm enerjili panoda, kapağı açık yapılır: yalnız eğitimli kişi, gözlük ve yalıtkan eldivenle, çıplak kısma değmeden.',
          'En yüksek linyede cihazların fişini tek tek çek; her seferinde okumadaki düşüşe bak.',
          'Fişlerin hepsi çekiliyken kaçak sürüyorsa sorun kablodadır: enerjiyi kes, yalıtım ölçerle devam et.',
        ] },
        { example: { title: 'RCD altındaki kaçakların toplamı', q: `Aynı 30 mA RCD'nin altındaki dört linyede kaçak pensi şunları gösteriyor: ${LEAK.map(([a, i]) => `${a.toLowerCase()} ${fmt(i, 1)} mA`).join(', ')}. RCD neden "durduk yere" atıyor olabilir?`, given: [`IΔn = 30 mA (gerçek açma 15–30 mA arasında)`, `Önerilen sürekli kaçak sınırı ≤ 0,3 · IΔn = ${fmt(LEAK_LIM, 0)} mA`], steps: [`Toplam (en kötü durum, aynı fazda): ${LEAK.map(([, i]) => fmt(i, 1)).join(' + ')} = **${fmt(LEAK_SUM, 1)} mA**.`, `Önerilen ${fmt(LEAK_LIM, 0)} mA sınırının üstünde ve açma aralığının (15–30 mA) içinde: küçük bir darbe ya da nemli hava RCD\'yi açtırır.`, `Mutfakta tek başına ${fmt(LEAK[2][1], 1)} mA var; ilk aranacak yer orası (bulaşık makinesi rezistansı, fırın, su ısıtıcı).`, `Mutfaktaki arıza giderilir ya da mutfak kendi RCD\'sine alınırsa kalan toplam ${fmt(LEAK_REST, 1)} mA olur ve bu sınırın altına ${LEAK_REST <= LEAK_LIM ? 'iner' : 'inmez'}.`], result: `Toplam ${fmt(LEAK_SUM, 1)} mA. Çözüm büyük RCD takmak değil; arızalı cihazı bulmak ve linyeleri birden çok 30 mA RCD\'ye bölmektir (bkz. **Sigortalar, kaçak akım ve aşırı gerilim**).` } },
        { box: 'mistake', text: 'Pensi iki damarlı (L+N) kablonun dış kılıfının üzerine takıp "akım sıfır, cihaz çalışmıyor" demek. Kılıfın içinde gidiş-dönüş akımı birbirini götürür. Ya kabloyu açıp tek damarı al ya da ölçümü panoda yap; prize takılan cihazlar için iletkenleri ayrılmış ölçüm adaptörü kullan.' },
      ],
    },
    // ---------------------------------------------------------------- 7
    {
      id: 'tesisat-test',
      title: 'Tesisat test cihazları',
      blocks: [
        { p: 'Yeni ya da yenilenmiş bir tesisatın teslim edilebilmesi için bir dizi ölçüm yapılır: koruma iletkeni sürekliliği, yalıtım direnci, topraklama direnci, çevrim empedansı, kaçak akım rölesi testi, faz sırası. Bu ölçümlerin çoğunu tek cihazda toplayan **çok fonksiyonlu tesisat test cihazları** vardır. Burada aletleri ve ölçüm mantığını, **Ölçüm, test ve devreye alma** bölümünde ise iş sırasını ve rapor yazmayı anlatıyoruz.' },
        { table: { head: ['Ölçüm', 'Ne ölçer', 'Cihaz / yöntem', 'Neden önemli'], rows: [
          ['PE sürekliliği', 'Koruma iletkeninin direnci', 'En az 200 mA DC test akımı, düşük direnç ölçümü', 'Kopuk PE: arızada gövde gerilimli kalır'],
          ['Yalıtım direnci', 'İletkenler arası ve iletken-toprak yalıtımı', 'İzolasyon ölçer (megger), 250/500/1000 V DC', 'Nem, hasar, ezik kablo, kaçak tespiti'],
          ['Topraklama direnci', 'Elektrot ile toprak arası direnç', '3 kazık yöntemi ya da pensli yöntem', 'TT sistemde RCD ile koruma koşulu'],
          ['Çevrim empedansı (Zs)', 'Arıza akım yolunun empedansı', 'Faz-PE çevrimine kısa test yükü uygulanır', 'Arızada sigortanın yeterince hızlı açıp açmayacağı'],
          ['Hat empedansı / kısa devre akımı', 'Faz-nötr ya da faz-faz çevrimi', 'Aynı yöntem L-N arası', 'Sigortaların kesme kapasitesi yeterli mi'],
          ['RCD testi', 'Açma akımı ve açma süresi', '½×, 1×, 5× IΔn testleri, rampa testi', 'RCD gerçekten koruyor mu'],
          ['Faz sırası', 'L1-L2-L3 dönüş yönü', 'Faz sırası göstergesi', 'Motorların yönü, üç fazlı cihazlar'],
          ['Polarite', 'Faz doğru kutupta mı', 'Test cihazı / çok fonksiyonlu cihaz', 'Anahtar fazı kesiyor mu, duy dış kovanı nötrde mi'],
        ] } },
        { h: 'İzolasyon (yalıtım direnci) ölçer' },
        { p: 'Yalıtım direnci ölçerler (sahadaki adıyla **megger**) devreye yüksek bir DC test gerilimi uygular ve yalıtımdan akan çok küçük akımdan direnci (MΩ) hesaplar. Test gerilimi, devrenin anma gerilimine göre seçilir. TS HD 60364-6\'da yaygın kabul gören değerler aşağıdadır.' },
        { table: { head: ['Devrenin anma gerilimi', 'Test gerilimi (DC)', 'En küçük yalıtım direnci'], rows: [
          ['SELV ve PELV (çok düşük gerilim)', '250 V', '0,5 MΩ'],
          ['500 V\'a kadar (230/400 V tesisat dahil)', '500 V', '1 MΩ'],
          ['500 V\'un üstü', '1000 V', '1 MΩ'],
        ] } },
        { fig: figInsulation(), caption: 'Tipik yalıtım ölçümü: ana şalter açık (enerji kesik), linye sigortaları kapalı (tüm hatlar ölçüme dahil), hassas cihazlar sökük ya da ayrılmış. L ve N köprülenip PE\'ye karşı 500 V DC ile ölçülür. Ayrıca L-N arası da ölçülebilir (bu durumda tüm yükler ayrılmış olmalı).' },
        { steps: ['Devrenin enerjisini kes, kilitle ve gerilim yokluğunu doğrula. Megger gerilimli devrede ölçüm yapmaz, ama yapmaya çalışırsa cihazın da sen de zarar görebilirsin.', 'Ölçüme dahil olacak hatlarda elektronik içeren cihazları (dimmer, hareket sensörü, LED sürücü, akıllı anahtar, parafudr, kombi, buzdolabı) ayır. 500 V DC bunları bozabilir ya da yanlış düşük sonuç verdirir. Ayıramıyorsan L ile N\'yi köprüle ve yalnız (L+N)-PE arasını ölç; gerekirse 250 V ile ön test yap.', 'Lambaları sök ya da anahtarları açık bırak; L-N ölçümünde lamba direnci sonucu "sıfır" gösterir.', 'Ölçer uçlarını bağla, test tuşuna bas ve değer sabitlenene kadar bekle.', 'Ölçüm bitince cihazın devreyi **deşarj etmesini bekle** (çoğu cihaz otomatik deşarj eder); uzun kablolarda kapasite birikmiş olabilir.', 'Sonucu rapora yaz: devre adı, test gerilimi, ölçülen değer.'] },
        { example: { title: 'Yalıtım ölçümünün yorumlanması', q: `Bir dairede üç linyeyi birlikte (L+N ile PE arası, 500 V DC) ölçüyorsun. Sonra ayrı ayrı ölçünce ${INS.map((r) => fmt(r, 1)).join(' MΩ, ')} MΩ buluyorsun. Birlikte ölçtüğünde ne görmeyi beklersin, sonuç kabul edilebilir mi?`, given: INS.map((r, i) => `R${i + 1} = ${fmt(r, 1)} MΩ`), steps: [`Linyeler birlikte ölçüldüğünde yalıtım dirençleri **paralel** bağlı gibidir: 1/R = 1/R1 + 1/R2 + 1/R3.`, `1/R = ${INS.map((r) => `1/${fmt(r, 1)}`).join(' + ')} → R ≈ **${fmt(INS_TOT, 2)} MΩ**.`, `Tek tek tüm linyeler 1 MΩ sınırının üstünde olduğu için kabul edilebilir. Ancak ${fmt(INS[2], 1)} MΩ\'luk linye diğerlerinden belirgin düşük: yeni bir tesisatta değerler genellikle yüzlerce MΩ\'dur. Bu linyede nem, ezik kablo ya da bağlı kalmış bir cihaz olabilir; araştırmak iyi bir uygulamadır.`], result: `Toplam ≈ ${fmt(INS_TOT, 2)} MΩ; tüm linyeler sınırın üstünde, ama düşük olan linye kontrol edilmeli. Toplu ölçüm 1 MΩ altında çıkarsa linyeleri ayırarak hatalı olanı bul.` } },
        { h: 'Toprak direnci ölçer: 3 kazık yöntemi' },
        { p: 'Topraklama elektrodunun direnci, elektrot ile "uzak toprak" arasındaki dirençtir. Ölçmek için toprağa iki yardımcı kazık çakılır: uzaktaki **akım kazığı (C)** ölçerin test akımını toprağa geri döndürür; aradaki **gerilim kazığı (P)** elektrot ile toprak arasındaki gerilimi ölçer. Ölçer R = U / I hesaplar.' },
        { fig: figEarth3(), caption: 'Üç kazık (düşen gerilim) yöntemi. P kazığı, E ile C arasındaki mesafenin yaklaşık %62\'sine çakılır. Doğruluk için P\'yi %52 ve %72\'ye de kaydırıp ölç: üç değer birbirine yakınsa (düz bölge) ölçüm geçerlidir; değerler çok farklıysa C kazığını uzaklaştır.' },
        { steps: ['Ölçülecek elektrodu (E) tesisatın topraklama iletkeninden ayır (ölçüm bağlantı klemensi açılır). Ayırmazsan ölçüm, tesisatın diğer topraklama yollarını da kapsar; ayırma işlemi sırasında tesisatın PE bağlantısının geçici olarak kesileceğini unutma: enerjiyi kes ya da güvenli bir yöntem uygula.', 'C kazığını elektrottan yeterince uzağa (elektrot boyunun birkaç katı, tipik olarak 20–40 m) çak.', 'P kazığını aynı doğrultuda E–C mesafesinin yaklaşık %62\'sine çak.', 'Ölçümü al; P\'yi ±%10 kaydırarak iki ölçüm daha al.', 'Sonuçları karşılaştır ve ortalamayı kaydet; elektrot bağlantısını yeniden sık.'] },
        { example: { title: 'Üç kazık okumalarını değerlendirme', q: `Bir TT tesisatta P kazığını üç konumda ölçüyorsun: ${EARTH.map(([p, r]) => `${p} → ${fmt(r, 1)} Ω`).join(', ')}. Sonuç güvenilir mi, 30 mA RCD ile koruma koşulu sağlanıyor mu?`, given: EARTH.map(([p, r]) => `${p}: ${fmt(r, 1)} Ω`), steps: [`Ortalama: (${EARTH.map(([, r]) => fmt(r, 1)).join(' + ')}) / 3 ≈ **${fmt(E_AVG, 1)} Ω**.`, `Ortalamadan en büyük sapma ≈ %${fmt(E_DEV, 1)}. Değerler birbirine yakın: P düz bölgede, ölçüm güvenilir.`, `TT sistemde RCD ile koruma için yaygın koşul R<sub>A</sub> · I<sub>Δn</sub> ≤ 50 V. 30 mA için R<sub>A</sub> ≤ 50 / 0,03 ≈ ${fmt(RA_MAX, 0)} Ω.`, `${fmt(E_AVG, 1)} Ω bu sınırın çok altında. (Yine de topraklama yönetmeliğinin ve dağıtım şirketinin istediği değerleri kontrol et.)`], result: `R<sub>A</sub> ≈ ${fmt(E_AVG, 1)} Ω; ölçüm güvenilir, 30 mA RCD için koşul sağlanıyor.` } },
        { p: '**Pensli toprak ölçer** ise kazık çakmadan, çok sayıda paralel topraklaması olan sistemlerde (ör. direkler, birbirine bağlı elektrotlar) ölçüm yapar: bir çene gerilim uygular, diğeri akımı ölçer. Tek elektrotlu bir evde, paralel yol olmadığı için pensli yöntem doğru sonuç vermez.' },
        { h: 'Çevrim empedansı ve RCD test cihazı' },
        { p: 'Çevrim empedansı (Zs), faz iletkeninden arıza noktasına, oradan PE ile trafoya dönen yolun toplam empedansıdır. Küçük Zs büyük arıza akımı demektir; sigortanın ya da MCB\'nin anlık açma bölgesine girmesi için arıza akımı yeterince büyük olmalıdır. Ölçer devreye çok kısa süreli bir yük bağlar ve gerilimdeki düşüşten empedansı hesaplar. RCD\'li devrelerde, RCD\'yi attırmamak için düşük akımlı (RCD dostu) ölçüm modu kullanılır.' },
        { example: { title: 'Zs ölçümünden arıza akımına', q: `Bir priz linyesinin en uzak prizinde Zs = ${fmt(ZS, 2)} Ω ölçüyorsun. Linye B16 ya da C16 ile korunuyor. Arızada anlık açma olur mu?`, given: [`U₀ = 230 V`, `Zs = ${fmt(ZS, 2)} Ω`, `B eğrisi anlık açma: 5 × In; C eğrisi: 10 × In`], steps: [`Beklenen arıza akımı: I<sub>k</sub> = U₀ / Zs = 230 / ${fmt(ZS, 2)} ≈ **${fmt(IK, 0)} A**.`, `B16 için gereken: 5 × 16 = ${IB16} A. ${fmt(IK, 0)} A > ${IB16} A → anlık açar.`, `C16 için gereken: 10 × 16 = ${IC16} A. ${fmt(IK, 0)} A > ${IC16} A → anlık açar.`, `Pay bırak: ölçüm soğuk kabloda yapılır, yük altında ısınan bakırın direnci artar. Bu yüzden ölçülen Zs\'nin hesap sınırının 0,8 katını geçmemesi istenir. C16 için sınır 230 / ${IC16} = ${fmt(ZMAX_C16, 2)} Ω, 0,8 katı ${fmt(ZOK_C16, 2)} Ω; ölçülen ${fmt(ZS, 2)} Ω bunun ${ZS <= ZOK_C16 ? 'altında' : 'üstünde'}.`], result: `I<sub>k</sub> ≈ ${fmt(IK, 0)} A; hem B16 hem C16 için anlık açma koşulu payıyla birlikte sağlanıyor.` } },
        { list: ['**RCD testleri:** ½ × IΔn\'de açmamalı (gereksiz açma kontrolü); 1 × IΔn\'de genel tip RCD için 300 ms içinde açmalı; 5 × IΔn\'de 40 ms içinde açmalı. **Rampa testi** akımı yavaşça artırarak gerçek açma akımını bulur (genellikle IΔn\'in yarısı ile tamamı arasında).', 'Test butonu yalnız RCD\'nin mekanizmasını dener; açma süresini ve PE bağlantısını test etmez. Teslimde ölçüm cihazıyla test zorunludur.', 'Testi 0° ve 180° (pozitif ve negatif yarım dalga) başlangıçlı ayrı ayrı yap; A tipi RCD\'lerde DC darbeli testler de vardır.'] },
        { h: 'Diğer yardımcı ölçü aletleri' },
        { list: ['**Faz sırası göstergesi:** Üç fazın sırasını (sağ/sol dönüş) gösterir. Motor bağlamadan ve üç fazlı priz montajından önce kullanılır; ters sırada motor ters döner, bazı cihazlar çalışmaz.', '**Termal kamera:** Yük altındaki panoda gevşek bağlantıları, aşırı yüklenmiş sigortaları ve dengesiz fazları sıcaklık farkı olarak gösterir. Aynı yük altındaki benzer bağlantıları karşılaştır; parlak metal yüzeyler (düşük yayınım) yanıltıcı düşük sıcaklık gösterir, yayınım ayarını yap. Pano kapağını açarken ark güvenliğini unutma.', '**Kablo bulucu (verici-alıcı):** Verici kabloya sinyal uygular, alıcı duvar içinde kabloyu izler; panoda hangi sigortanın hangi linyeyi beslediğini bulmak için de kullanılır (sigorta tanımlayıcı).', '**Prob uçları ve aksesuarlar:** Prob kabloları da ölçü aletinin parçasıdır; CAT sınıfı ve akım değeri yazılı olmalı. Yalıtımı çatlak, ucu gevşek problar atılır. Pano için kısa uçlu (4 mm) koruyucular, prizler için uzun uç; timsah kıskaçlar ellerin serbest kalmasını sağlar.', '**Lüksmetre ve gerilim kaydedici:** Aydınlatma düzeyi ve uzun süreli gerilim dalgalanmalarını izlemek için.'] },
        { box: 'tip', text: 'Çok fonksiyonlu test cihazında ölçüm sonuçlarını hafızaya kaydet ve devre adıyla etiketle; rapor yazarken zaman kazanırsın. Ölçüm sırasında her linyenin hangi prizde ölçüldüğünü de not et (en uzak nokta).' },
      ],
    },
    // ---------------------------------------------------------------- 8
    {
      id: 'cat',
      title: 'Ölçüm kategorileri (CAT) ve güvenli ölçüm',
      blocks: [
        { p: 'Şebekede yalnız 230 V yoktur; yıldırım, şalt manevraları ve büyük yüklerin anahtarlanması kısa süreli **darbe gerilimleri** (binlerce volt) üretir. Bu darbeler kaynağa yaklaştıkça büyür ve arkasındaki kısa devre enerjisi artar. Bir ölçü aleti ölçüm sırasında böyle bir darbeye maruz kalırsa, içinde ark başlayabilir ve ark, şebekenin kısa devre gücüyle beslenerek patlamaya dönüşebilir. **CAT** (ölçüm kategorisi) sınıfları, ölçü aletinin hangi noktada bu tehlikeye dayanacak şekilde tasarlandığını gösterir (TS EN 61010 serisi).' },
        { fig: figCat(), caption: 'Ölçüm kategorileri tesisat boyunca: şebeke bağlantısı ve sayaç (CAT IV), bina tesisatı ve dağıtım panosu (CAT III), prize takılan cihazlar (CAT II), şebekeden ayrılmış korumalı elektronik devreler (CAT I; yeni standart baskılarında "CAT O" ya da kategorisiz).' },
        { table: { head: ['Kategori', 'Nerede', 'Örnekler', 'Darbe dayanımı (600 V sınıfında, tipik)'], rows: [
          ['CAT IV', 'Alçak gerilim tesisatının kaynağı', 'Sayaç, ana giriş kablosu, havai hat bağlantısı, bina girişindeki ana koruma', '8 kV'],
          ['CAT III', 'Bina içindeki sabit tesisat', 'Dağıtım panosu, baralar, MCB\'ler, sabit motorlar, sabit bağlı cihazlar, buat ve linyeler', '6 kV'],
          ['CAT II', 'Prize takılan cihazlar ve priz devreleri', 'Ev aletleri, el aletleri, priz çıkışı', '4 kV'],
          ['CAT I / O', 'Şebekeye doğrudan bağlı olmayan devreler', 'Pille çalışan devreler, adaptör çıkışı, korumalı elektronik', 'Üretici belirtir'],
        ] } },
        { list: ['Bir ölçerin etiketindeki **CAT sınıfı ve gerilim birlikte** okunur: "CAT III 600 V" ile "CAT IV 300 V" farklı şeylerdir. Pano işleri için en az CAT III 600 V; sayaç ve giriş için CAT IV seç.', 'Ölçü aletinin CAT sınıfı, **zincirin en zayıf halkası** kadardır: CAT III ölçerle CAT II prob kullanırsan sistem CAT II\'dir.', 'Bağımsız test kuruluşunun işareti olan cihazı tercih et; üzerine CAT yazılmış her cihaz gerçekten o testi geçmiş değildir.', 'Ölçerin kasası çatlak, pil kapağı açık, prob yalıtımı hasarlıysa CAT sınıfı geçersizdir.'] },
        { h: 'Güvenli ölçüm adımları' },
        { steps: ['**Ölçümün gerekli olup olmadığını düşün.** Gerilimsiz ölçebiliyorsan gerilimsiz ölç.', '**Doğru aleti seç:** CAT sınıfı yere uygun, işlev doğru (gerilim için test cihazı ya da multimetre, akım için pens).', '**Aleti kontrol et:** Kasa, prob ve kablolar sağlam mı? Pil yeterli mi?', '**Kademeyi ve girişi kontrol et:** V ölçümünde A girişinde uç olmasın.', '**Önce bilinen kaynakta dene** (gerilim ölçümünde).', '**KKD:** Gözlük şart; pano içinde yalıtkan eldiven ve gerektiğinde yüz siperi.', '**Tek elle çalış,** probları parmak korumasının gerisinden tut, önce COM (nötr/toprak) ucunu bağla.', '**Durumu kaydet** ve probları sökerken önce faz ucunu kaldır.'] },
        { h: 'Bakım ve kalibrasyon' },
        { list: ['**Pil:** Düşük pil yanlış ölçüm demektir. Uzun süre kullanmayacağın cihazın pilini çıkar; akan pil cihazı bozar.', '**Sigorta:** Akım girişi sigortası yanmışsa yalnız üreticinin belirttiği tip ve değerdeki yüksek kesme kapasiteli sigortayla değiştir.', '**Prob ve kablolar:** Çatlak, ezik, uç gevşekliği; süreklilik kademesinde probları birbirine değdirerek uç direncini kontrol et.', '**Temizlik:** Nemli bez; çözücü kullanma. Kirli ve nemli kasa yüzey kaçak yolu oluşturur.', '**Saklama:** Kutusunda, toz ve nemden uzak; araç bagajında aşırı sıcakta bırakma.', '**Kalibrasyon:** Ölçü aletleri zamanla kayar. Tesisat test cihazları, toprak ve yalıtım ölçerler belirli aralıklarla akredite bir laboratuvarda kalibre ettirilir (genellikle yılda bir önerilir; üreticinin ve işin gerektirdiği aralığa uy). Teslim raporunda kullanılan cihazın kalibrasyon tarihi yazılır.', '**Günlük kontrol:** Kalibrasyon arasında bilinen bir değerde (bilinen priz gerilimi, bilinen direnç) cihazı dene; tutarsızlık görürsen kullanma.'] },
        { checklist: { id: 'aletler-aylik-bakim', title: 'Ölçü aletlerinin aylık bakımı', items: [
          'Test cihazı ve multimetre bilinen gerilimde doğru gösteriyor',
          'Piller sağlam, yedek pil çantada, akmış pil yok',
          'Prob kablolarında çatlak, ezik, çıplak yer yok',
          'Problar birbirine değince okunan direnç düşük ve sabit',
          'Uç koruyucular ve CAT yazısı yerinde',
          'Akım girişi sigortası doğru tip ve sağlam (yedeği var)',
          'Kasa kuru ve temiz, pil kapağı kapalı',
          'Kalibrasyon tarihi geçmemiş',
          'Yalıtımlı aletlerin sapında iç renk görünmüyor',
        ] } },
        { box: 'mistake', text: 'Ucuz, CAT sınıfı belirsiz bir multimetreyle ana panoda ölçüm yapmak. Ev elektroniği için yapılmış bir ölçerin sayaç girişinde kullanılması, darbe geriliminde içten ark yapıp elinde patlamasına yol açabilir. Ölçü aleti bir güvenlik ekipmanıdır.' },
        { box: 'tip', text: 'Yeni başlayan biri için iyi bir başlangıç seti: CAT III/IV iki kutuplu gerilim test cihazı, True RMS CAT III 600 V multimetre ve True RMS pens ampermetre. Tesisat test cihazı, toprak ve yalıtım ölçer daha sonra, teslim ve test işleri yapmaya başladığında alınır.' },
      ],
    },
    // ---------------------------------------------------------------- 9
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Pano ve klemens işlerinde 1000 V VDE (çift üçgen işaretli) yalıtımlı alet kullan; ucu vida başını tam dolduran tornavida seç.',
          'Çok telli iletkenlere kesiti doğru yüksük; cıvatalı bağlantıya halka pabuç; büyük kesitte hidrolik pense. Bükerek bant ekleme kalıcı ek değildir.',
          'Klemensler üreticinin verdiği torkla, tork tornavidasıyla sıkılır; gevşek bağlantı ısınır, fazla sıkılan bağlantı ezilir.',
          'Faz kalemi ve temassız dedektör gerilim yokluğu kontrolü için kullanılmaz; iki kutuplu test cihazı ve dene-ölç-dene kullanılır.',
          'Multimetrede gerilim paralel, akım seri ölçülür; akım girişine takılı uçla prize dokunmak kısa devre ve arktır. Bozuk dalga biçimlerinde True RMS ölçer gerekir.',
          'Pens ampermetreye tek iletken alınır; L ve N birlikte alınırsa okuma sıfıra yakındır, bu da kaçak akım pensinin çalışma ilkesidir.',
          'Yalıtım direnci 230/400 V devrede 500 V DC ile ölçülür, en az 1 MΩ beklenir; SELV/PELV için 250 V ve 0,5 MΩ.',
          'Toprak direnci 3 kazık yöntemiyle, P kazığı %62\'de ve ±%10 kaydırılarak ölçülür; çevrim empedansından arıza akımı I = U₀ / Zs ile bulunur.',
          'CAT IV kaynak, CAT III bina tesisatı, CAT II priz ve cihazlar; ölçer ve prob en az ölçülen yerin kategorisinde olmalı.',
        ] },
        { check: [
          { q: 'Çok telli 2,5 mm² bir iletkeni vidalı klemense bağlamadan önce ne yaparsın?', a: 'Klemensin soyma uzunluğuna göre soyarım, 2,5 mm² kesitli ve klemens derinliğine uygun boyda bir yüksüğü yüksük sıkma pensesiyle sıkarım, sonra klemensi üreticinin torkuyla sıkarım.' },
          { q: 'Pensi iki damarlı bir kablonun dış kılıfına taktığında neden sıfıra yakın değer okursun?', a: 'Faz ve nötrdeki akımlar eşit büyüklükte ve ters yönlüdür; çenenin içinde oluşturdukları manyetik alanlar birbirini götürür. Akım ölçmek için tek damar çeneye alınmalıdır.' },
          { q: 'Multimetrede akım ölçümü bittikten sonra ilk yapman gereken nedir? Neden?', a: 'Kırmızı probu A girişinden V girişine geri takmak ve kademeyi değiştirmek. Aksi hâlde bir sonraki gerilim ölçümünde ölçer düşük dirençli akım girişiyle kısa devre yapar.' },
          { q: 'Açık uçlu bir kabloda multimetre 110 V gösteriyor, iki kutuplu test cihazı hiçbir şey göstermiyor. Ne düşünürsün, nasıl doğrularsın?', a: 'Büyük olasılıkla yan kablodan kapasitif olarak kapılan hayalet gerilimdir; multimetrenin girişi çok yüksek empedanslıdır. LoZ kademesiyle ya da düşük empedanslı test cihazıyla ölçüp gerilimin çöktüğünü görürsem hayalettir. Yine de kabloyu gerilimsiz kabul etmeden kaynağını bulmalıyım.' },
          { q: '230/400 V bir konut tesisatında yalıtım ölçümünü hangi test gerilimiyle yaparsın, en az ne beklersin? Ölçümden önce neye dikkat edersin?', a: '500 V DC ile, en az 1 MΩ beklerim. Öncesinde enerjiyi kesip kilitler, gerilim yokluğunu doğrular, elektronik cihazları (dimmer, sensör, LED sürücü, parafudr) ayırır ya da L-N\'yi köprüleyip yalnız PE\'ye karşı ölçerim.' },
          { q: 'Üç kazık yönteminde P kazığını neden üç farklı konumda ölçersin?', a: 'P kazığının elektrot ve akım kazığının etki alanlarının dışında, "düz bölgede" olduğunu doğrulamak için. Üç değer birbirine yakınsa ölçüm geçerlidir; çok farklıysa akım kazığı yeterince uzak değildir.' },
          { q: 'Bir linyede Zs = 1,2 Ω ölçtün. B16 için anlık açma koşulu sağlanır mı?', a: 'I = 230 / 1,2 ≈ 192 A. B16 için gereken 5 × 16 = 80 A. 192 A > 80 A olduğu için sağlanır.' },
          { q: 'Ana panoda ve sayaç girişinde ölçüm yapmak için ölçerinin hangi CAT sınıfında olması gerekir?', a: 'Dağıtım panosu için en az CAT III (pratikte 600 V), sayaç ve bina girişi için CAT IV. Prob ve aksesuarlar da aynı kategoride olmalı.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Multimetreyle akım ölçtün, probları A girişinde unuttun ve prizde gerilim ölçmek istedin. Ne olur?', o: ['Ölçer 0 V gösterir, tehlike yoktur', 'Ölçer prizi kısa devre eder, ark oluşur', 'Ölçer gerilimi eksik gösterir', 'Ölçer kendini V girişine geçirir'], a: 1, why: 'Akım girişi çok küçük dirençli bir şönttür; prize paralel bağlanınca kısa devre olur. Akım ölçümü biter bitmez kırmızı prob V girişine döner.' },
    { q: 'Pensle iki damarlı kablonun üstünden ölçtün, ısıtıcı çalıştığı hâlde 0 A gördün. Neden?', o: ['Isıtıcının akımı pens için çok küçüktür', 'Isıtıcı yalnız reaktif akım çekiyordur', 'Kablonun PVC kılıfı manyetik alanı keser', 'Gidiş ve dönüş akımı birbirini götürür'], a: 3, why: 'L ve N akımları eşit ve ters yönlüdür, çenedeki alan sıfırlanır. Tek damar alınmalıdır. Aynı özellik kaçak pensinde bilerek kullanılır.' },
    { q: `Küçük bir akımı ölçmek için iletkeni pens çenesinden ${TURN_N} tur geçirdin, pens ${fmt(TURN_I, 1)} A gösterdi. Gerçek akım kaç amper?`, o: [`${fmt(TURN_I * TURN_N, 1)} A`, `${fmt(TURN_I, 1)} A`, `${fmt(TURN_I / TURN_N, 2)} A`, `${fmt(TURN_I / Math.sqrt(TURN_N), 2)} A`], a: 2, why: `Pens tur sayısı kadar büyük okur: ${fmt(TURN_I, 1)} / ${TURN_N} = ${fmt(TURN_I / TURN_N, 2)} A. Bölmek yerine çarpmak tipik hatadır.` },
    { q: 'Çok telli 2,5 mm² iletkeni vidalı klemense bağlayacaksın. Doğru uç hazırlığı hangisi?', o: ['2,5 mm² yüksük, yüksük pensesiyle sıkılır', 'Uç lehimlenip sertleştirilir, sonra vida sıkılır', 'Teller elle burulup doğrudan klemense sokulur', '4 mm² yüksük takılıp kombine penseyle ezilir'], a: 0, why: 'Yüksük kesiti iletkenle aynı olur ve kendi pensesiyle sıkılır. Lehim vida altında akar, burulan teller dağılır, büyük yüksük boşlukta kalır.' },
    { q: 'Açık uçlu bir kabloda multimetre 95 V gösteriyor, LoZ kademesinde gerilim 2 V\'a düşüyor. Bu ne anlama gelir?', o: ['Nötr hattı kopmuştur', 'Kapasitif hayalet gerilimdir', 'Hatta DC gerilim vardır', 'Multimetrenin sigortası atmıştır'], a: 1, why: 'Düşük empedanslı kademe zayıf kapasitif gerilimi çökertir; gerçek besleme olsaydı değer değişmezdi. Yine de dokunmadan önce dene-ölç-dene yapılır.' },
    { q: 'Sayaç çıkışındaki klemenste ölçüm yapması gereken yetkili kişi hangi ölçeri seçer?', o: ['CAT II 1000 V ölçer, CAT II 1000 V prob', 'CAT III 300 V ölçer, CAT IV 600 V prob', 'CAT IV 600 V ölçer, CAT II 600 V prob', 'CAT IV 600 V ölçer, CAT IV 600 V prob'], a: 3, why: 'Kaynağa yakın yer CAT IV ister ve sistem en zayıf parçası kadar güvenlidir. CAT II prob, CAT IV ölçeri de CAT II\'ye düşürür.' },
    { q: '230/400 V konut linyesinde yalıtım ölçümü için doğru ayar ve kabul sınırı hangisi?', o: ['500 V DC, en az 1 MΩ', '230 V AC, en az 1 MΩ', '500 V DC, en az 1 kΩ', '1000 V DC, en az 0,5 MΩ'], a: 0, why: '500 V\'a kadar devrelerde 500 V DC ve en az 1 MΩ. 0,5 MΩ yalnız SELV/PELV (250 V DC) içindir; ölçüm alternatif gerilimle yapılmaz.' },
    { q: 'Yalıtım ölçümünde L-N arası 0,00 MΩ çıktı, (L+N)-PE arası 200 MΩ. İlk düşüneceğin şey ne?', o: ['Kablo suya girmiş, yalıtımı bozulmuştur', 'PE iletkeni bir ekte kopmuştur', 'Hatta takılı bir yük ya da lamba kalmıştır', 'Test gerilimi bu devre için yetersizdir'], a: 2, why: 'L-N arasında takılı kalan lamba, trafo ya da cihaz direnci sonucu sıfırlar. Toprağa karşı yalıtım iyi olduğuna göre ıslak kablo değil, takılı yük aranır.' },
    { q: `En uzak prizde Zs = ${fmt(ZS, 2)} Ω ölçtün. Beklenen faz-toprak arıza akımı yaklaşık kaç amper?`, o: [`${fmt(230 * ZS, 0)} A`, `${fmt(IK, 0)} A`, `${fmt(400 / ZS, 0)} A`, `${fmt(IK / Math.sqrt(3), 0)} A`], a: 1, why: `I = U₀ / Zs = 230 / ${fmt(ZS, 2)} ≈ ${fmt(IK, 0)} A. Faz-toprak arızasında 400 V ya da √3 kullanılmaz.` },
    { q: 'Üç kazık yönteminde okumalar %52\'de 12 Ω, %62\'de 19 Ω, %72\'de 31 Ω çıktı. Ne yaparsın?', o: ['Üç değerin ortalamasını alıp rapora yazarım', 'Güvenli tarafta kalmak için 31 Ω yazarım', 'Kural %62 olduğu için 19 Ω değerini yazarım', 'Akım kazığını uzaklaştırıp yeniden ölçerim'], a: 3, why: 'Değerler birbirine yakın değilse P kazığı düz bölgede değildir, etki alanları çakışıyordur. C kazığı uzaklaştırılır; hiçbir değer rapora yazılmaz.' },
    { q: 'Tek elektrotlu bir evde kazıksız (çift çeneli) pensli toprak ölçer neden kullanılmaz?', o: ['Akımın döneceği paralel toprak yolu yoktur', 'Pens şebekenin 50 Hz frekansında çalışmaz', 'Topraklama iletkeni pensin çenesine sığmaz', 'Yöntem yalnız yaş ve killi toprakta çalışır'], a: 0, why: 'Bu yöntem test akımını diğer paralel topraklamalardan döndürür. Tek elektrotta çevrim kapanmaz; üç kazık yöntemi gerekir.' },
    { q: 'LED\'li ve inverterli yüklerin olduğu bir linyede ortalama duyarlı pens 6 A, True RMS pens 9 A gösteriyor. Hangisi doğru?', o: ['6 A, ucuz ölçer daha kararlıdır', '7,5 A, ortalaması alınır', '9 A, dalga biçimi bozuk olduğu için', 'İkisi de yanlış, akım yalnız seri ölçülür'], a: 2, why: 'Sivri akım dalgalarında ortalama duyarlı ölçer düşük gösterir. Kablo ve sigorta gerçek etkin değerle, yani 9 A ile ısınır.' },
    { q: 'Aşağıdakilerden hangisi RCD\'nin açma süresini gerçekten ölçer?', o: ['Test butonuna basmak', 'RCD test cihazıyla 1× ve 5× IΔn denemek', 'Faz ile toprağı kısa devre etmek', 'Multimetreyle L-PE gerilimini okumak'], a: 1, why: 'Buton yalnız mekanizmayı dener, süreyi ve PE yolunu göstermez. Ölçüm cihazı milisaniyeyi verir. Kısa devre denemek tehlikeli ve anlamsızdır.' },
    { q: 'Klemens yanındaki yalıtım sararmış ve sertleşmiş. Doğru onarım hangisi?', o: ['Klemens vidasını bir tur daha sıkmak', 'Sararan yere iki kat izole bant sarmak', 'Kontak spreyi sıkıp klemensi kapatmak', 'Sağlam yere kadar kesip klemensi yenilemek'], a: 3, why: 'Isınmış bakır oksitlenir, yalıtım özelliğini yitirir, klemensin yayı ya da dişi yumuşar. Yalnız sıkmak arızayı erteler; sebep (yük, tork, kesit) de bulunur.' },
    { q: `Dört linyenin kaçakları toplamı ${fmt(LEAK_SUM, 1)} mA, hepsi aynı 30 mA RCD altında ve RCD ara sıra atıyor. Doğru çözüm hangisi?`, o: ['Kaçaklı cihazı bulup linyeleri RCD\'lere bölmek', 'Aynı yere 30 mA yerine 300 mA RCD takmak', 'RCD\'yi köprüleyip yalnız sigortaları bırakmak', 'Kaçağı yüksek linyenin toprak hattını ayırmak'], a: 0, why: `RCD 15–30 mA arasında açabilir, ${fmt(LEAK_SUM, 1)} mA bu aralığın içindedir. 300 mA insanı korumaz; köprülemek ve toprağı ayırmak ölümcül hatadır.` },
  ],
};
