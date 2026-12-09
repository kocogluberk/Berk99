// Elektrikçinin El Kitabı — Mevzuat, meslek ve iş yönetimi
import { svg, text, small, arrow, box, jbox, socket, lamp } from './draw.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const up = (v, step = 1) => Math.ceil(v / step - 1e-9) * step;

// ---------------------------------------------------------------- Örnek 1: priz linyesi metrajı (tek oda)
const M1 = (() => {
  const H = 2.8; // tavan yüksekliği
  const buatH = 2.5; // buat yüksekliği (tavandan 30 cm aşağı)
  const prizH = 0.4;
  const panoDikey = 1.0;
  const panoYatay = 9.0;
  const buatP1 = 1.5;
  const p1p2 = 3.0;
  const p2p3 = 3.0;
  const r1 = panoDikey + panoYatay;
  const r2 = buatP1 + (buatH - prizH);
  const rota = r1 + r2 + p1p2 + p2p3;
  const ucSay = 7; // buat 2, P1 2, P2 2, P3 1
  const ucPay = 0.15;
  const panoPay = 0.5;
  const tek = rota + ucSay * ucPay + panoPay;
  const fire = 0.1;
  const renk = tek * (1 + fire);
  return { H, buatH, prizH, panoDikey, panoYatay, buatP1, p1p2, p2p3, r1, r2, rota, ucSay, ucPay, panoPay, tek, fire, renk, renkUp: up(renk, 5), toplam: renk * 3, boru: rota * 1.05 };
})();

// ---------------------------------------------------------------- Örnek 2: aydınlatma sortisi (adi anahtar)
const M2 = (() => {
  const H = 2.8;
  const buatH = 2.5;
  const anahtarH = 1.1;
  const linye = 10.0; // pano → buat rotası (Örnek 1 ile aynı güzergâh)
  const anYatay = 0.5;
  const lmYatay = 2.5;
  const rAn = anYatay + (buatH - anahtarH);
  const rLm = lmYatay + (H - buatH);
  const pb = 0.15; // buat ucu payı
  const pp = 0.5; // pano ucu payı
  const pl = 0.3; // armatür ucu payı
  const pa = 0.15; // anahtar kutusu payı
  const faz = linye + pp + pb + (rAn + pb + pa); // pano→buat→anahtar
  const donus = rAn + pa + pb + (rLm + pb + pl); // anahtar→buat→lamba
  const mavi = linye + pp + pb + (rLm + pb + pl);
  const sy = mavi;
  const fire = 0.1;
  const kahve = (faz + donus) * (1 + fire);
  return { H, buatH, anahtarH, linye, anYatay, lmYatay, rAn, rLm, faz, donus, mavi, sy, fire, kahve, maviF: mavi * (1 + fire), syF: sy * (1 + fire), toplam: kahve + 2 * mavi * (1 + fire) };
})();

// ---------------------------------------------------------------- Örnek 3: 3+1 daire hızlı metraj (sorti ortalaması)
const M3 = (() => {
  const ay = { n: 16, rota: 6 };
  const pr = { n: 24, rota: 5 };
  const oz = { n: 6, rota: 14 };
  const lAy = { n: 4, rota: 12 };
  const lPr = { n: 5, rota: 12 };
  const fire = 0.1;
  const k15 = (ay.n * ay.rota + lAy.n * lAy.rota) * 3 * (1 + fire);
  const k25 = (pr.n * pr.rota + lPr.n * lPr.rota + oz.n * oz.rota) * 3 * (1 + fire);
  const boru16 = (ay.n * ay.rota + pr.n * pr.rota) * 1.05;
  const boru20 = (lAy.n * lAy.rota + lPr.n * lPr.rota + oz.n * oz.rota) * 1.05;
  return { ay, pr, oz, lAy, lPr, fire, k15, k25, boru16, boru20, renk15: up(k15 / 3, 5), renk25: up(k25 / 3, 5) };
})();

// ---------------------------------------------------------------- Örnek 4: işçilik (adam-saat) tahmini
const AS = (() => {
  const birim = [
    ['Aydınlatma sortisi', M3.ay.n, 0.5, 0.3, 0.25],
    ['Priz sortisi', M3.pr.n, 0.6, 0.3, 0.25],
    ['Özel hat (fırın, klima, kombi…)', M3.oz.n, 0.8, 0.6, 0.3],
  ];
  const satir = birim.map(([ad, n, kaba, kablo, ince]) => ({ ad, n, kaba, kablo, ince, top: n * (kaba + kablo + ince) }));
  const sortiTop = satir.reduce((s, r) => s + r.top, 0);
  const pano = 6;
  const test = 4;
  const ara = sortiTop + pano + test;
  const pay = 0.15;
  const toplam = ara * (1 + pay);
  const ekip = 2;
  const gunSaat = 8;
  const gun = toplam / (ekip * gunSaat);
  return { satir, sortiTop, pano, test, ara, pay, toplam, ekip, gunSaat, gun, gunUp: up(gun, 0.5) };
})();

// ---------------------------------------------------------------- Şekil 1: proje–onay–kabul akışı
const FLOW = (() => {
  const W = 110;
  const Hb = 44;
  const xs = [10, 140, 270, 400];
  const rows = [30, 112, 194];
  const items = [
    [0, 0, 'Keşif, ihtiyaç', 'müşteri + usta'],
    [0, 1, 'Proje çizimi', 'yetkili müellif'],
    [0, 2, 'Proje onayı', 'ilgili kurum'],
    [0, 3, 'Kaba tesisat', 'boru, buat, kutu'],
    [1, 3, 'Kablo ve pano', 'ince montaj'],
    [1, 2, 'Ölçüm ve test', 'test raporu'],
    [1, 1, 'Bağlantı başvuru', 'dağıtım şirketi'],
    [1, 0, 'Kontrol, kabul', 'eksik → düzelt'],
    [2, 0, 'Enerji, sayaç', 'abonelik'],
    [2, 1, 'Teslim dosyası', 'şema, rapor, belge'],
  ];
  let s = '';
  for (const [r, c, t, sub] of items) {
    const x = xs[c];
    const y = rows[r];
    s += `<rect class="hb-fill" x="${x}" y="${y}" width="${W}" height="${Hb}" rx="6"/>`;
    s += box(x, y, W, Hb);
    s += text(x + W / 2, y + 18, t);
    s += small(x + W / 2, y + 34, sub);
  }
  const mid = (r) => rows[r] + Hb / 2;
  // 1. satır soldan sağa
  for (let c = 0; c < 3; c++) s += arrow(xs[c] + W, mid(0), xs[c + 1] - 2, mid(0));
  // 1→2. satır (sağ uçta aşağı)
  s += arrow(xs[3] + W / 2, rows[0] + Hb, xs[3] + W / 2, rows[1] - 2);
  // 2. satır sağdan sola
  for (let c = 3; c > 0; c--) s += arrow(xs[c], mid(1), xs[c - 1] + W + 2, mid(1));
  // 2→3. satır (sol uçta aşağı)
  s += arrow(xs[0] + W / 2, rows[1] + Hb, xs[0] + W / 2, rows[2] - 2);
  s += arrow(xs[0] + W, mid(2), xs[1] - 2, mid(2));
  // geri dönüş: kabul → test (kesik)
  s += `<path class="sk-a hb-dash" d="M${xs[0] + 30} ${rows[1] + Hb} V${rows[1] + Hb + 14} H${xs[2] + W / 2} V${rows[1] + Hb + 4}" marker-end="url(#ar)"/>`;
  s += small(xs[2] + W / 2 + 6, rows[1] + Hb + 26, 'eksik varsa: düzelt, yeniden ölç', 'start');
  s += small(xs[2] + W / 2 + 6, rows[2] + 34, 'Kurum ve sıra yapı türüne', 'start');
  s += small(xs[2] + W / 2 + 6, rows[2] + 46, 've bölgeye göre değişir.', 'start');
  return svg(s, 520, 250);
})();

// ---------------------------------------------------------------- Şekil 2: iş programı (Gantt benzeri)
const GANTT = (() => {
  const x0 = 170;
  const wk = 55; // bir hafta genişliği
  const y0 = 34;
  const dy = 22;
  const rows = [
    ['Keşif, teklif, sipariş', 0, 0.6, 'biz'],
    ['Kaba: boru, buat, kutu', 0.6, 1.4, 'biz'],
    ['Sıva (sıvacı)', 1.8, 1.2, 'diger'],
    ['Kablo çekme', 3.0, 0.8, 'biz'],
    ['Alçı, boya (boyacı)', 3.0, 1.6, 'diger'],
    ['Mutfak, banyo dolabı', 4.0, 0.8, 'diger'],
    ['Pano montajı', 3.8, 0.6, 'biz'],
    ['Anahtar-priz, armatür', 4.6, 0.8, 'biz'],
    ['Test ve teslim', 5.4, 0.5, 'biz'],
  ];
  let s = '';
  for (let w = 0; w <= 6; w++) s += `<path class="sk-s hb-dash" d="M${x0 + w * wk} ${y0 - 8} V${y0 + rows.length * dy}"/>`;
  for (let w = 0; w < 6; w++) s += small(x0 + w * wk + wk / 2, y0 - 12, `${w + 1}. hafta`);
  rows.forEach(([ad, b, d, k], i) => {
    const y = y0 + i * dy;
    s += text(x0 - 6, y + 14, ad, 'end');
    const cls = k === 'biz' ? 'hb-fill' : 'hb-zone';
    s += `<rect class="${cls}" x="${x0 + b * wk}" y="${y + 4}" width="${d * wk}" height="14" rx="3"/>`;
    s += `<rect class="sk-s${k === 'biz' ? '' : ' hb-dash'}" x="${x0 + b * wk}" y="${y + 4}" width="${d * wk}" height="14" rx="3"/>`;
  });
  // kilometre taşları
  const ms = (x, y, lbl) => `<path class="sk-s" d="M${x} ${y - 6} L${x + 6} ${y} L${x} ${y + 6} L${x - 6} ${y} Z"/>${small(x, y + 16, lbl)}`;
  const yb = y0 + rows.length * dy + 14;
  s += ms(x0 + 1.8 * wk, yb, 'kaba kontrol');
  s += ms(x0 + 5.9 * wk, yb, 'teslim');
  // açıklama
  const ly = yb + 30;
  s += `<rect class="hb-fill" x="20" y="${ly - 9}" width="22" height="11"/><rect class="sk-s" x="20" y="${ly - 9}" width="22" height="11"/>`;
  s += small(48, ly, 'elektrik ekibi', 'start');
  s += `<rect class="hb-zone" x="140" y="${ly - 9}" width="22" height="11"/><rect class="sk-s hb-dash" x="140" y="${ly - 9}" width="22" height="11"/>`;
  s += small(168, ly, 'diğer ustalar (koordinasyon)', 'start');
  return svg(s, 520, ly + 12);
})();

// ---------------------------------------------------------------- Şekil 3: metraj krokisi (plan + kesit)
const KROKI = (() => {
  let s = '';
  // plan: oda
  const R = { x: 90, y: 40, w: 200, h: 170 };
  s += `<rect class="sk-s" x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}"/>`;
  s += small(R.x + R.w / 2, R.y - 8, 'PLAN (ölçeksiz)');
  // kapı boşluğu (sol duvar)
  s += `<path class="sk-s" d="M${R.x} ${R.y + 110} A34 34 0 0 1 ${R.x + 34} ${R.y + 144}"/>`;
  // pano (koridorda)
  s += `<rect class="sk-s" x="22" y="180" width="30" height="20"/>`;
  s += small(37, 214, 'Pano');
  // buat
  const B = [130, 62];
  s += jbox(B[0], B[1], 9);
  s += small(B[0] + 14, B[1] - 8, 'B', 'start');
  // boru güzergâhı pano → buat (koridor tavanı, sonra oda tavanı)
  s += `<path class="sk-w" d="M37 180 V${B[1]} H${B[0] - 9}"/>`;
  s += small(62, B[1] - 6, '9 m');
  s += small(26, 120, '1 m', 'end');
  // prizler (alt duvar boyunca)
  const P = [
    [175, 196, 'P1'],
    [225, 196, 'P2'],
    [275, 196, 'P3'],
  ];
  s += `<path class="sk-w" d="M${B[0]} ${B[1] + 9} V184 H${P[2][0]}"/>`;
  for (const [x, y, l] of P) s += socket(x, y) + small(x, y + 22, l);
  s += small(200, 178, '3 m');
  s += small(250, 178, '3 m');
  s += small(152, 178, '1,5 m');
  s += small(136, 130, '2,1 m iniş', 'start');
  // lamba ve anahtar
  s += lamp(210, 120);
  s += `<path class="sk-s hb-dash" d="M${B[0] + 7} ${B[1] + 5} L201 113"/>`;
  s += `<circle class="sk-s" cx="104" cy="130" r="5"/><path class="sk-s" d="M107 126 L114 118"/>`;
  s += `<path class="sk-s hb-dash" d="M${B[0] - 7} ${B[1] + 5} L107 125"/>`;
  s += small(104, 116, 'A');
  // kesit (sağ taraf)
  const K = { x: 330, y: 40, w: 170, h: 170 };
  s += small(K.x + K.w / 2, K.y - 8, 'KESİT (duvar yüzü)');
  const fl = K.y + K.h; // döşeme çizgisi
  const sc = K.h / M1.H; // m → birim
  s += `<path class="sk-s" d="M${K.x} ${K.y} H${K.x + K.w} M${K.x} ${fl} H${K.x + K.w}"/>`;
  s += small(K.x + K.w - 2, K.y - 2 + 12, 'tavan', 'end');
  s += small(K.x + K.w - 2, fl - 4, 'döşeme', 'end');
  const yB = fl - M1.buatH * sc;
  const yP = fl - M1.prizH * sc;
  const yA = fl - M2.anahtarH * sc;
  const bx = K.x + 50;
  s += jbox(bx, yB, 8);
  s += `<path class="sk-w" d="M${bx} ${yB + 8} V${yP - 6}"/>`;
  s += `<rect class="sk-s" x="${bx - 7}" y="${yP - 6}" width="14" height="12"/>`;
  s += `<path class="sk-w" d="M${bx + 8} ${yB} H${bx + 56} V${yA - 6}"/>`;
  s += `<rect class="sk-s" x="${bx + 49}" y="${yA - 6}" width="14" height="12"/>`;
  s += small(bx - 14, yB + 3, `${fmt(M1.buatH, 2)} m`, 'end');
  s += small(bx - 14, yP + 3, `${fmt(M1.prizH, 2)} m`, 'end');
  s += small(bx + 70, yA + 3, `${fmt(M2.anahtarH, 2)} m`, 'start');
  s += small(bx - 14, K.y + 12, `${fmt(M1.H, 2)} m`, 'end');
  s += small(bx + 6, (yB + yP) / 2 + 3, `${fmt(M1.buatH - M1.prizH, 2)} m`, 'start');
  s += small(K.x + K.w / 2, fl + 16, 'yükseklikler döşemeden');
  return svg(s, 520, 240);
})();

const ASrows = AS.satir.map((r) => [r.ad, String(r.n), fmt(r.kaba, 2), fmt(r.kablo, 2), fmt(r.ince, 2), fmt(r.top, 1)]);

export default {
  sections: [
    // ============================================================ 1
    {
      id: 'mevzuat',
      title: 'Mevzuat ve standartların haritası',
      blocks: [
        {
          p: 'Elektrik işi yalnız teknik bir iş değildir; yaptığın her tesisat bir **yönetmeliğe**, bir **standarda** ve çoğu zaman bir **onay sürecine** bağlıdır. Usta olmanın yarısı vidayı sıkmaksa, öbür yarısı “bunu hangi kural istiyor, kim kontrol edecek, kâğıdını kim imzalayacak?” sorularını bilmektir. Bu kısım sana bir harita verir: hangi belge neyi anlatır, hangi kurum neye karışır. Madde numarası ezberletmeyeceğim; çünkü mevzuat değişir. Sana kalıcı olarak lazım olan, **nereye bakacağını bilmek**.',
        },
        { h: 'Yönetmelik, standart, şartname: farkı ne?' },
        {
          list: [
            '**Kanun ve yönetmelik:** devletin bağlayıcı kurallarıdır. Uymamanın hukuki sonucu vardır. Elektrik iç tesisatında temel yönetmelikler Enerji ve Tabii Kaynaklar Bakanlığı tarafından yayımlanır.',
            '**Standart (TS, TS EN, TS HD):** teknik “nasıl yapılır” belgeleridir. TSE yayımlar; Avrupa (EN, HD) ve uluslararası (IEC) standartların Türkçe karşılıklarıdır. Yönetmelik bir standarda atıf yaptığında o standart da fiilen bağlayıcı hâle gelir.',
            '**Teknik şartname:** işverenin (kamu kurumu, müteahhit, site yönetimi) o işe özel istedikleridir. Yönetmelikten daha sıkı olabilir, daha gevşek olamaz.',
            '**Proje:** bu kuralların o binaya uygulanmış hâlidir. Sahada projeye uyarsın; projede açık bir hata görürsen kendi kafana göre değiştirmez, müellifle (projeyi çizen yetkili) konuşursun.',
          ],
        },
        { h: 'Elektrikçinin bilmesi gereken başlıca belgeler' },
        {
          table: {
            head: ['Belge', 'Ne anlatır', 'Sahada nerede karşına çıkar'],
            rows: [
              ['Elektrik İç Tesisleri Yönetmeliği', 'Binaların iç tesisatı: linye, sorti, kesit, koruma, tesis kuralları', 'Konut, işyeri, ortak alan tesisatının her aşaması'],
              ['Elektrik Tesislerinde Topraklamalar Yönetmeliği', 'Topraklama sistemleri, eşpotansiyel, dokunma gerilimi', 'Temel topraklaması, pano PE barası, ölçüm'],
              ['Elektrik İç Tesisleri Proje Hazırlama Yönetmeliği', 'Projenin içeriği, çizim kuralları, hesaplar, kimin hazırlayacağı', 'Proje okuma, proje değişikliği, onay'],
              ['Elektrik Kuvvetli Akım Tesisleri Yönetmeliği', 'Kuvvetli akım tesislerinin genel güvenlik kuralları', 'Trafo, OG bağlantı, büyük tesisler'],
              ['İş sağlığı ve güvenliği mevzuatı', 'İşveren ve çalışanın yükümlülükleri, risk değerlendirmesi, eğitim', 'Şantiye, işyeri, ekip yönetimi'],
              ['Elektrik piyasası bağlantı ve tüketici mevzuatı (EPDK)', 'Şebekeye bağlantı, sayaç, abonelik, tüketici hakları', 'Sayaç başvurusu, güç artırımı, abonelik'],
              ['Yapı ve imar mevzuatı', 'Ruhsat, yapı denetimi, yapı kullanma izni (iskân)', 'Yeni bina, tadilat, kat ilavesi'],
              ['TS HD 60364 serisi', 'Alçak gerilim tesisleri: koruma, seçim-tesis, doğrulama (test), özel yerler', 'Kesit seçimi, RCD, banyo bölgeleri, test'],
              ['TS EN 61439', 'Alçak gerilim panoları', 'Pano seçimi, montaj, etiket'],
              ['TS EN 60898-1 / TS EN 61008-61009', 'Otomatik sigorta (MCB) ve kaçak akım cihazları (RCD, RCBO)', 'Koruma elemanı seçimi'],
              ['TS EN 62305', 'Yıldırımdan korunma', 'Paratoner, iniş iletkeni, risk analizi'],
              ['TS HD 308', 'İletken renk kodları', 'Kablo seçimi, pano içi düzen'],
              ['TS EN 60529 / TS EN 62262', 'IP (toz-su) ve IK (darbe) koruma sınıfları', 'Dış mekân, banyo, sanayi armatür ve prizleri'],
              ['TS EN 61557', 'Tesisat test cihazlarının özellikleri', 'Ölçü aletinin uygunluğu'],
            ],
          },
        },
        {
          box: 'note',
          title: 'Güncel sürüm kuralı',
          text: 'Yönetmelikler ve standartlar zaman zaman değiştirilir, yerine yenisi çıkar ya da maddeleri düzeltilir. Bu kitap sana **hangi belgeye bakacağını** söyler; **kesin hükmü** her zaman yürürlükteki yönetmeliğin ve standardın **güncel sürümünden** kontrol et. Resmî Gazete, ilgili bakanlığın mevzuat sayfası, TSE ve meslek odaları güvenilir kaynaklardır. Forumda okunan “yönetmelik böyle diyor” sözünü kaynağını görmeden uygulama.',
        },
        { h: 'Kim neyi düzenler, kim neyi kontrol eder?' },
        {
          table: {
            head: ['Kurum', 'Rolü (genel çerçeve)', 'Senin işinle ilişkisi'],
            rows: [
              ['Enerji ve Tabii Kaynaklar Bakanlığı', 'Elektrik tesisleriyle ilgili teknik yönetmelikleri çıkarır', 'Uyacağın iç tesisat ve topraklama kuralları'],
              ['EPDK (Enerji Piyasası Düzenleme Kurumu)', 'Piyasa, bağlantı, sayaç ve tüketici kurallarını düzenler', 'Bağlantı ve sayaç süreçlerinin çerçevesi'],
              ['Dağıtım şirketi', 'Şebekeyi işletir; bağlantı görüşü, sayaç, enerji verme, kontrol', 'Sayaç öncesi her şey onundur; başvuru ve kabulde muhatap'],
              ['Görevli tedarik şirketi', 'Abonelik ve faturalama', 'Müşterinin abonelik işlemleri'],
              ['Belediye', 'Yapı ruhsatı, yapı kullanma izni, imar', 'Yeni yapıda projelerin ruhsat dosyasına girmesi'],
              ['Yapı denetim kuruluşu', 'Ruhsatlı yapılarda uygulamanın projeye uygunluğunu denetler', 'Kaba ve ince işlerde kontrol, tutanak'],
              ['EMO (Elektrik Mühendisleri Odası)', 'Mühendislerin meslek odası; proje ve yetki belgeleri, meslek içi eğitim', 'Proje müellifi, yetki belgesi, eğitimler'],
              ['Milli Eğitim Bakanlığı', 'Mesleki eğitim: çıraklık, kalfalık, ustalık belgeleri', 'Usta olarak işyeri açma, çırak yetiştirme'],
              ['MYK (Mesleki Yeterlilik Kurumu)', 'Ulusal yeterliliklere göre sınav ve mesleki yeterlilik belgesi', 'Bazı işlerde belge şartı'],
              ['Çalışma ve Sosyal Güvenlik Bakanlığı', 'İş sağlığı ve güvenliği mevzuatı ve denetimi', 'Ekip çalıştırıyorsan yükümlülüklerin'],
            ],
          },
        },
        {
          p: 'Tablodaki roller **genel çerçevedir**. Hangi belgeyi hangi kurumun onaylayacağı; yapının türüne (konut, işyeri, sanayi), gücüne, ruhsat durumuna ve bölgedeki uygulamaya göre değişebilir. İşe başlamadan önce müşteriye ve gerekiyorsa dağıtım şirketine “bu iş için hangi süreç işleyecek?” diye sor; süreci baştan bilmek sonradan sökme-takma derdini önler.',
        },
        {
          box: 'mistake',
          title: 'Sık yapılan hata: “Tadilat, kimse bakmaz”',
          text: 'Tadilatta kural gevşemez. Sayaç değişikliği, güç artırımı, yeni bağımsız bölüm, kat ilavesi gibi durumlarda dağıtım şirketi ve belediye süreçleri yeniden işler. Projesiz ve kontrolsüz yapılan bir tadilat, ileride bir kaza ya da yangında **ilk sorgulanacak** iştir; imzası olmasa bile işi yapan sen olduğun için sorumluluk da sana döner.',
        },
        {
          box: 'tip',
          text: 'Telefonuna ya da bilgisayarına bir “mevzuat klasörü” aç: temel yönetmeliklerin güncel metni, sık kullandığın standart tablolarının özeti, dağıtım şirketinin başvuru belgeleri listesi. Yılda bir kez (ya da duyduğun bir değişiklikten sonra) güncelle. Müşteriye “yönetmelik bunu istiyor” derken metni gösterebilmek güven kazandırır.',
        },
      ],
    },
    // ============================================================ 2
    {
      id: 'meslek-yolu',
      title: 'Meslek yolu ve yetki belgeleri',
      blocks: [
        {
          p: 'Elektrikçilik usta-çırak ilişkisiyle öğrenilen, ama artık belgeyle ölçülen bir meslektir. Hangi belgeyle hangi işi yapabileceğini bilmek, hem seni hukuken korur hem de müşteriye güven verir. Bu kısımda yolu baştan sona çizelim.',
        },
        { h: 'Usta-çırak yolu: mesleki eğitim belgeleri' },
        {
          steps: [
            '**Çırak:** Bir ustanın yanında çalışarak ve mesleki eğitim merkezinde teorik ders alarak başlar. Bu dönemde iş “ustanın gözetiminde” yapılır; çırak tek başına gerilim altındaki bir tesise müdahale etmez.',
            '**Kalfa:** Çıraklık eğitimini ve sınavını başaran kalfalık belgesi alır. Kalfa işi bağımsız yürütmeye başlar ama işyeri açma ve çırak yetiştirme yetkisi ustalık belgesiyle gelir.',
            '**Usta:** Ustalık sınavını geçen ustalık belgesi alır. Bu belge kendi adına işyeri açmanın ve çırak yetiştirmenin yolunu açar. Ustaöğreticilik için ayrıca eğitim gerekir.',
            '**Mesleki yeterlilik belgesi (MYK):** Ulusal yeterliliklere göre yapılan teorik ve uygulamalı sınavla verilir. Bazı tehlikeli işlerde bu belge çalışmanın şartıdır; elektrik tesisatçılığının kapsamı ve geçerlilik koşulları için güncel listeyi kontrol et.',
          ],
        },
        { h: 'Okul yolu: teknisyen, tekniker, mühendis' },
        {
          table: {
            head: ['Unvan', 'Eğitim', 'Tipik görev', 'Not'],
            rows: [
              ['Elektrik teknisyeni', 'Mesleki ve teknik Anadolu lisesi', 'Uygulama, montaj, bakım, arıza', 'Yetkileri ilgili yönetmelikle sınırlıdır'],
              ['Elektrik teknikeri', 'Meslek yüksekokulu (ön lisans)', 'Uygulama, işletme, belirli sınırlarda proje', 'Proje yetkisinin sınırı güç ve tesis türüne bağlıdır'],
              ['Elektrik mühendisi', 'Lisans (elektrik, elektrik-elektronik)', 'Proje, hesap, onay, kontrol, işletme sorumluluğu', 'EMO üyeliği ve ilgili yetki belgeleri gerekir'],
              ['Usta (mesleki eğitim)', 'Çıraklık-kalfalık-ustalık', 'Tesisat uygulaması, işyeri açma', 'Proje müellifi değildir'],
            ],
          },
        },
        {
          p: 'Mühendis, tekniker ve teknisyenlerin elektrik tesislerinde hangi güce kadar proje çizebileceği, hangi işleri imzalayabileceği **ayrı bir yönetmelikle** düzenlenir ve zaman içinde değişmiştir. Bu yüzden burada bir kW sınırı yazmıyorum. Kendi yetkini ya da çalıştığın kişinin yetkisini **EMO ve ilgili mevzuatın güncel hâlinden** öğren. Yetkin olmayan bir projenin altına imza atmak ya da başkasının imzasını “ödünç” almak meslekte en ağır hatalardan biridir.',
        },
        { h: 'EMO yetki belgeleri ve “müellif” kavramı' },
        {
          list: [
            '**Proje müellifi:** projeyi hazırlayan ve imzalayan yetkili kişidir. Projeden doğan teknik sorumluluk onundur.',
            '**Uygulama sorumlusu / fenni mesul:** projenin sahada doğru uygulanmasından sorumlu yetkili kişidir. Yapının türüne göre adı ve kapsamı değişebilir.',
            '**Yetki belgesi:** EMO, mühendis üyelerine belirli işler (örneğin proje, yapı denetimi, test-ölçüm, belirli tesis türleri) için meslek içi eğitim ve belge sistemi uygular. Hangi belgenin hangi işe gerektiğini odanın güncel düzenlemelerinden öğren.',
            '**Usta ve tekniker olarak sen:** projeyi okur, uygular, ölçer, kayıt tutarsın. Projeyi değiştirmen gerekiyorsa müellife sorarsın; değişiklik yazılı olarak projeye işlenir.',
          ],
        },
        {
          box: 'warn',
          title: 'Yetki sınırı, güvenlik sınırıdır',
          text: 'Sayaç öncesi bağlantılar, şebeke tarafındaki her müdahale ve orta gerilim tesisleri **dağıtım şirketinin ve yetkili personelin** işidir. Sayaç mührünü sökmek, kaçak bağlantı yapmak, trafo binasına girmek “bilen biri yaparsa olur” denecek işler değildir: hem hayati tehlike hem suçtur. Yetkin dışında bir iş geldiğinde “bu benim işim değil, şu kişiye/kuruma yönlendireyim” demek profesyonelliktir.',
        },
        {
          box: 'tip',
          text: 'Belgelerinin (ustalık, MYK, iş güvenliği eğitimi, varsa ilk yardım) fotoğrafını telefonunda, aslını dosyada tut. Kurumsal müşteriler, site yönetimleri ve müteahhitler teklifle birlikte bu belgelerin kopyasını ister. Bitiş tarihi olan belgelerin yenileme zamanını takvimine yaz.',
        },
        {
          box: 'life',
          text: 'Mahallede “her işi yapan” elektrikçi yerine “ne yaptığını belgeleyen” elektrikçi tercih ediliyor. Site yönetimleri artık bakım sözleşmesinde test raporu, kurumsal müşteriler yetki belgesi istiyor. Belge, işin kalitesini garanti etmez ama kapıyı açar; kalite o kapıdan içeride kalmanı sağlar.',
        },
      ],
    },
    // ============================================================ 3
    {
      id: 'proje-surec',
      title: 'Proje, onay, sayaç ve kabul süreci',
      blocks: [
        {
          p: 'Yeni bir binada ya da kapsamlı bir tadilatta tesisat, bir dizi adımdan geçerek “enerjili ve kullanılan” hâle gelir. Adımların adı ve sırası kuruma, yapının türüne ve bölgeye göre biraz değişir; ama mantık hep aynıdır: **önce kâğıt, sonra iş, sonra ölçü, sonra kabul**.',
        },
        { fig: FLOW, caption: 'Tipik süreç: keşiften teslim dosyasına. Kesik çizgi, kontrolde eksik çıkarsa düzeltip yeniden ölçme döngüsüdür. Kurumların adı ve sırası yapının türüne ve bölgeye göre değişir.' },
        { h: 'Adım adım' },
        {
          steps: [
            '**Keşif ve ihtiyaç:** Müşterinin ne istediğini, binanın durumunu, mevcut bağlantı gücünü öğren (bkz. keşif kısmı). Güç ihtiyacı mevcut bağlantıyı aşıyorsa güç artırımı başvurusu gerekecektir; bunu en başta söyle.',
            '**Proje çizimi:** Yetkili müellif iç tesisat projesini hazırlar: kat planları üzerinde sortiler, linyeler, pano şemaları, kolon şeması, yük ve gerilim düşümü hesapları, topraklama. Usta olarak sahadan bilgi verirsin: duvar yapısı, tavan, mevcut kolon.',
            '**Proje onayı:** Proje ilgili kuruma onaya sunulur. Yeni yapılarda bu çoğu zaman ruhsat dosyasının bir parçasıdır; mevcut yapılarda güç artırımı ya da yeni abonelik başvurusunda dağıtım şirketi istenen belgeleri belirler. Onaylı projenin bir kopyası şantiyede bulunsun.',
            '**Kaba tesisat:** Boru, buat, ankastre kutular, pano kutusu, temel topraklaması ve eşpotansiyel bağlantılar. Sıva öncesi fotoğrafla kayıt al; yapı denetimi varsa kaba kontrol bu aşamada yapılır.',
            '**Kablo ve ince montaj:** Kablo çekme, pano montajı, anahtar-priz, armatür. Projeden sapma olduysa not al.',
            '**Ölçüm ve test:** Süreklilik, yalıtım direnci, polarite, topraklama direnci, çevrim empedansı, RCD testi (bkz. **Ölçüm, test ve devreye alma** bölümü). Sonuçları test raporuna yaz, imzala.',
            '**Bağlantı ve sayaç başvurusu:** Müşteri (ya da yetkilendirdiği kişi) dağıtım şirketine başvurur. İstenen belgeler (proje, test raporu, kimlik, tapu/kira belgesi vb.) dönemden döneme değişebilir; güncel listeyi şirketten öğren.',
            '**Kontrol ve kabul:** Dağıtım şirketi ya da ilgili kontrol elemanı yerinde kontrol eder. Eksik varsa yazılı bildirir; düzeltip yeniden ölçer, yeniden kontrole çağırırsın.',
            '**Enerji verilmesi ve abonelik:** Sayaç takılır, enerji verilir, abonelik açılır. İlk enerjide pano başında ol: gerilimleri, faz sırasını, RCD testini bir kez daha yap.',
            '**Teslim dosyası:** Pano şeması, as-built çizim, test raporu, ürün belgeleri ve garanti şartları müşteriye imza karşılığı verilir.',
          ],
        },
        {
          box: 'warn',
          text: 'Sayaç takılmadan “geçici” olarak komşudan, ortak alandan ya da şebekeden enerji almak hem tehlikeli hem kaçak kullanımdır. Şantiyede enerji gerekiyorsa dağıtım şirketinden **şantiye aboneliği** alınır ve şantiye panosu RCD’li, topraklı kurulur (bkz. **Özel yerler ve sistemler** bölümü).',
        },
        { h: 'Sayaç başvurusunda sık istenenler' },
        {
          table: {
            head: ['Belge / bilgi', 'Kim hazırlar', 'Dikkat'],
            rows: [
              ['Onaylı iç tesisat projesi', 'Proje müellifi', 'Sahadaki durumla aynı olmalı'],
              ['Test / ölçüm raporu', 'Yetkili ölçüm yapan kişi', 'Ölçü aletinin kalibrasyonu geçerli olmalı'],
              ['Kimlik, mülkiyet ya da kira belgesi', 'Müşteri', 'Abonelik kimin adına açılacaksa'],
              ['Yapı kullanma izni ya da ilgili yazı', 'Belediye / müşteri', 'Yeni yapılarda istenebilir'],
              ['Bağlantı görüşü, güç bilgisi', 'Dağıtım şirketi / müellif', 'Güç artırımında yeniden değerlendirilir'],
            ],
          },
        },
        {
          p: 'Bu liste **örnektir**; dağıtım şirketleri belgeleri ve süreci kendi duyurularıyla günceller, bazı işlemler çevrim içi yapılabilir hâle gelmiştir. Müşteriye “şu belgeleri hazırla” demeden önce şirketin güncel listesine bak; eksik belge yüzünden kaybedilen bir hafta, senin iş programını da kaydırır.',
        },
        {
          box: 'mistake',
          text: 'Test raporunu ölçmeden, “her zamanki değerlerle” doldurmak. Bu hem sahte belgedir hem de ilk arızada ortaya çıkar: yalıtım direnci 0,3 MΩ olan bir hatta raporda 500 MΩ yazıyorsa, yangın sonrası incelemede ilk bakılan kâğıt o olur. Ölçmediğin değeri yazma; ölçemiyorsan “ölçülmedi” yaz ve nedenini belirt.',
        },
      ],
    },
    // ============================================================ 4
    {
      id: 'kesif-metraj',
      title: 'Keşif ve metraj',
      blocks: [
        {
          p: '**Keşif**, işi teklif vermeden önce yerinde görmektir; **metraj** ise işin miktarını (sorti sayısı, kablo ve boru metresi, kutu, malzeme adedi) çıkarmaktır. İyi bir keşif ve metraj olmadan verilen teklif ya seni zarara sokar ya da müşteriyi kaçırır. Ustaların “işin parası keşifte kazanılır” sözü boşuna değildir.',
        },
        { h: 'Keşfe giderken yanında olsun' },
        {
          list: [
            'Şerit metre (5–8 m) ve mümkünse lazer metre; not defteri ya da tablet; telefon (fotoğraf, video).',
            'Gerilim kontrol kalemi değil, **iki uçlu gerilim test cihazı** ve multimetre: mevcut tesisatın durumuna bakacaksan.',
            'Pens ampermetre: mevcut tüketimi ve dengesizliği görmek için.',
            'Fener, merdiven (küçük), eldiven. Pano kapağını açacaksan iş güvenliği kuralların geçerlidir.',
            'Basit bir keşif formu (aşağıdaki soru listesi) ve kat planı varsa kopyası.',
          ],
        },
        { h: 'Müşteriye sorulacak sorular' },
        {
          steps: [
            'İş ne? Yeni tesisat mı, tadilat mı, arıza mı, ilave mi (klima, ocak, şarj ünitesi)?',
            'Bina ne zaman yapılmış, tesisat ne zaman yenilenmiş? Topraklama var mı, pano içinde RCD var mı?',
            'Bağlantı gücü ve sayaç tipi ne (tek faz/üç faz)? Yeni yükler bu gücü aşacak mı?',
            'Hangi odaya kaç priz, nerede lamba, nerede anahtar isteniyor? Mobilya ve mutfak yerleşimi belli mi?',
            'Özel hatlar: ocak, fırın, bulaşık ve çamaşır makinesi, kurutma, kombi, klimalar, termosifon, ileride elektrikli araç şarjı?',
            'Zayıf akım: data, TV, diyafon, alarm, kamera isteniyor mu? (bkz. **Zayıf akım tesisatı** bölümü)',
            'Duvarlar ne: tuğla, gazbeton, betonarme, alçı levha? Tavan asma mı? Kırım-sıva kimde?',
            'İş ne zaman başlayabilir, diğer ustalar (sıvacı, alçıcı, boyacı, mutfakçı) kim ve ne zaman gelecek?',
            'Bina yönetimi çalışma saatleri, gürültü, asansör, malzeme indirme konusunda kural koymuş mu?',
            'Bütçe beklentisi ve öncelik: hepsi birden mi, aşamalı mı?',
          ],
        },
        { h: 'Ölçü ve fotoğraf' },
        {
          p: 'Her odanın en ve boyunu, tavan yüksekliğini, kapı ve pencere yerlerini ölç; panonun yerini ve odaların panoya uzaklığını not et. Ölçülerin hepsini aynı noktadan (örneğin oda köşesinden) al ki sonradan krokide birleştirebilesin. Fotoğrafı rastgele değil, **sistemli** çek: her odada dört duvar ve tavan, pano dışı ve içi (kapak açıkken, gerilimli parçalara dokunmadan), sayaç bölgesi, kolon güzergâhı, topraklama bağlantısı. Fotoğrafa oda adıyla not düş; üç gün sonra hangi duvarın hangi odaya ait olduğunu hatırlamazsın.',
        },
        { fig: KROKI, caption: 'Metraj krokisi: solda plan (pano → buat → prizler, lamba ve anahtar), sağda duvar kesiti (buat, priz ve anahtar yükseklikleri). Örnek 1 ve 2 bu krokiden hesaplanır.' },
        { h: 'Metraj mantığı' },
        {
          list: [
            '**Sorti sayımı:** Her tüketim noktası (lamba, priz, anahtar sonrası lamba grubu, özel cihaz) bir sortidir. Planı odadan odaya dolaş, kategorilere göre say: aydınlatma, priz, özel hat.',
            '**Rota (güzergâh) uzunluğu:** Boru ve kablonun izlediği yolun uzunluğudur. Kuş uçuşu değil, **duvar ve tavan üzerinden** ölçülür: yatay mesafe + düşey inişler.',
            '**Düşey mesafe:** Buat çoğunlukla tavana yakındır; prize iniş = buat yüksekliği − priz yüksekliği; anahtara iniş = buat yüksekliği − anahtar yüksekliği; lambaya çıkış = tavan − buat.',
            '**Uç payı (buat payı):** Her buat ve kutuda bağlantı için iletken bırakılır (tipik 10–20 cm); panoda daha fazla (pano içi düzen için 0,5 m civarı); armatür ucunda biraz daha.',
            '**İletken sayısı:** Tek damarlı iletkenle çalışıyorsan rota × iletken sayısı kadar kablo gider (her renk ayrı). Çok damarlı kabloda rota kadar kablo gider.',
            '**Fire:** Kesim, eğri büküm ve hata için %5–10 eklenir; makara boyuna göre yukarı yuvarlanır.',
          ],
        },
        {
          example: {
            title: 'Örnek 1: Priz linyesinin kablo ve boru metrajı',
            q: 'Krokideki odada pano → buat (B) → P1 → P2 → P3 priz linyesi tek damarlı 2,5 mm² iletkenle (kahverengi, mavi, yeşil-sarı) çekilecek. Her renkten kaç metre iletken, kaç metre boru gerekir?',
            given: [
              `Panodan tavana düşey ${fmt(M1.panoDikey)} m, tavan boyunca yatay ${fmt(M1.panoYatay)} m`,
              `Buat yüksekliği ${fmt(M1.buatH, 2)} m, priz yüksekliği ${fmt(M1.prizH, 2)} m`,
              `B → P1 yatay ${fmt(M1.buatP1)} m; P1 → P2 ${fmt(M1.p1p2)} m; P2 → P3 ${fmt(M1.p2p3)} m`,
              `Uç payı ${fmt(M1.ucPay, 2)} m (buat/kutu), pano payı ${fmt(M1.panoPay)} m, fire %${M1.fire * 100}`,
            ],
            steps: [
              `Pano → buat rotası: ${fmt(M1.panoDikey)} + ${fmt(M1.panoYatay)} = ${fmt(M1.r1)} m.`,
              `Buat → P1: yatay ${fmt(M1.buatP1)} m + iniş (${fmt(M1.buatH, 2)} − ${fmt(M1.prizH, 2)}) = ${fmt(M1.r2, 2)} m.`,
              `Prizler arası: ${fmt(M1.p1p2)} + ${fmt(M1.p2p3)} m. Toplam rota = ${fmt(M1.r1)} + ${fmt(M1.r2, 2)} + ${fmt(M1.p1p2 + M1.p2p3)} = **${fmt(M1.rota, 2)} m**.`,
              `Uç payları: ${M1.ucSay} uç × ${fmt(M1.ucPay, 2)} m + pano ${fmt(M1.panoPay)} m = ${fmt(M1.ucSay * M1.ucPay + M1.panoPay, 2)} m. Bir renk için net = ${fmt(M1.tek, 2)} m.`,
              `Fire %${M1.fire * 100} ile bir renk = ${fmt(M1.renk, 2)} m → makara/kesim için **${M1.renkUp} m** al.`,
              `Boru: rota + %5 dirsek-kesim payı = ${fmt(M1.boru, 1)} m → ${up(M1.boru)} m.`,
            ],
            result: `Her renkten ${M1.renkUp} m (toplam yaklaşık ${fmt(M1.toplam, 0)} m iletken) ve ${up(M1.boru)} m boru. Pratikte üç renk aynı anda çekileceği için üç makarayı birlikte açarsın.`,
          },
        },
        {
          example: {
            title: 'Örnek 2: Aydınlatma sortisi (adi anahtar)',
            q: 'Aynı odaya tavandaki lamba için adi anahtarlı bir aydınlatma sortisi çekilecek (1,5 mm², tek damarlı). Linye panodan aynı güzergâhla buata gelir. Renklere göre metrajı çıkar.',
            given: [
              `Pano → buat rotası ${fmt(M2.linye)} m (Örnek 1 ile aynı)`,
              `Anahtar yüksekliği ${fmt(M2.anahtarH, 2)} m, buattan yatay ${fmt(M2.anYatay)} m`,
              `Lamba buattan yatay ${fmt(M2.lmYatay)} m, tavan ${fmt(M2.H, 2)} m, buat ${fmt(M2.buatH, 2)} m`,
              'Uç payları: buat ve anahtar 0,15 m, pano 0,5 m, armatür 0,3 m; fire %10',
            ],
            steps: [
              `Buat → anahtar rotası: ${fmt(M2.anYatay)} + (${fmt(M2.buatH, 2)} − ${fmt(M2.anahtarH, 2)}) = ${fmt(M2.rAn, 2)} m. Buat → lamba: ${fmt(M2.lmYatay)} + (${fmt(M2.H, 2)} − ${fmt(M2.buatH, 2)}) = ${fmt(M2.rLm, 2)} m.`,
              `Faz (kahverengi): pano → buat → anahtar = ${fmt(M2.faz, 2)} m. Anahtar dönüşü (kahverengi ya da siyah): anahtar → buat → lamba = ${fmt(M2.donus, 2)} m.`,
              `Nötr (mavi) ve koruma (yeşil-sarı): pano → buat → lamba = her biri ${fmt(M2.mavi, 2)} m. Anahtara nötr ve PE gitmez (adi anahtar, metal olmayan kutu).`,
              `Fire %10: faz + dönüş = ${fmt(M2.kahve, 1)} m; mavi = ${fmt(M2.maviF, 1)} m; yeşil-sarı = ${fmt(M2.syF, 1)} m.`,
            ],
            result: `Toplam yaklaşık ${fmt(M2.toplam, 0)} m 1,5 mm² iletken. Dönüşü siyahla çekersen kahverengi ve siyahı ayrı makaradan sayarsın; renk düzeni için bkz. **Kablolar ve kesit seçimi** bölümü.`,
          },
        },
        {
          example: {
            title: 'Örnek 3: Bir dairenin hızlı metrajı (sorti ortalamasıyla)',
            q: 'Keşifte 3+1 bir dairede sorti sayımı yapıldı. Ayrıntılı kroki çizmeden önce teklif için hızlı bir kablo ve boru tahmini lazım. Daha önceki işlerinden sorti başına ortalama rota uzunluklarını biliyorsun.',
            given: [
              `Aydınlatma sortisi ${M3.ay.n} adet (ort. ${M3.ay.rota} m rota), priz sortisi ${M3.pr.n} adet (ort. ${M3.pr.rota} m)`,
              `Özel hat ${M3.oz.n} adet, panodan doğrudan (ort. ${M3.oz.rota} m)`,
              `Linyeler: aydınlatma ${M3.lAy.n} × ${M3.lAy.rota} m, priz ${M3.lPr.n} × ${M3.lPr.rota} m`,
              'Her hat 3 iletken; fire %10; boru payı %5',
            ],
            steps: [
              `1,5 mm²: (${M3.ay.n}×${M3.ay.rota} + ${M3.lAy.n}×${M3.lAy.rota}) m rota × 3 iletken × 1,1 = ${fmt(M3.k15, 0)} m → renk başına yaklaşık ${M3.renk15} m.`,
              `2,5 mm²: (${M3.pr.n}×${M3.pr.rota} + ${M3.lPr.n}×${M3.lPr.rota} + ${M3.oz.n}×${M3.oz.rota}) m × 3 × 1,1 = ${fmt(M3.k25, 0)} m → renk başına yaklaşık ${M3.renk25} m.`,
              `Boru 16 mm (sortiler): ${fmt(M3.boru16, 0)} m; boru 20 mm (linyeler ve özel hatlar): ${fmt(M3.boru20, 0)} m.`,
              'Fırın-ocak gibi yüksek güçlü bir hat 4 mm² ya da daha kalın çıkarsa o hattı 2,5 mm² toplamından düşüp ayrı yaz.',
            ],
            result: `Teklif için yaklaşık ${fmt(M3.k15, 0)} m 1,5 mm² ve ${fmt(M3.k25, 0)} m 2,5 mm² iletken, ${fmt(M3.boru16 + M3.boru20, 0)} m boru. Bu bir tahmindir; iş kesinleşince krokiyle (Örnek 1–2 gibi) kontrol et.`,
          },
        },
        {
          box: 'tip',
          text: 'Her işin sonunda gerçek harcadığın kablo ve boru miktarını sorti sayısına böl ve bir deftere yaz. Birkaç işten sonra “sorti başına ortalama” değerlerin kendi çalışma tarzına göre oturur ve hızlı metrajın şaşmaz hâle gelir. Başkasının ortalamasıyla teklif verme; duvar yapısı, tavan yüksekliği ve kendi güzergâh alışkanlığın sonucu değiştirir.',
        },
        {
          box: 'mistake',
          text: 'Kuş uçuşu mesafeyle metraj yapmak. Kablo duvardan, tavandan, köşelerden dolaşır; kuş uçuşu ölçü gerçek rotanın çoğu zaman yarısı kadardır. Bir de düşey inişleri unutma: her priz için tavandan neredeyse iki metre iniş vardır.',
        },
      ],
    },
    // ============================================================ 5
    {
      id: 'malzeme-teklif',
      title: 'Malzeme listesi, işçilik ve teklif',
      blocks: [
        {
          p: 'Metrajı çıkardın; şimdi bunu müşterinin anlayacağı, senin de sonradan arkasında durabileceğin bir **malzeme listesi** ve **teklife** dönüştüreceksin. Burada somut fiyat yazmıyorum: fiyatlar bölgeye, zamana ve tedarikçiye göre çok değişir. Önemli olan **yapı**: neyi listelersen, neyi dışarıda bırakırsan, nasıl yazarsan anlaşmazlık çıkmaz.',
        },
        { h: 'Malzeme listesi şablonu' },
        {
          table: {
            head: ['No', 'Kalem', 'Özellik', 'Birim', 'Miktar', 'Not'],
            rows: [
              ['1', 'Tek damarlı iletken', '1,5 mm² kahverengi', 'm', String(M3.renk15), 'Aydınlatma'],
              ['2', 'Tek damarlı iletken', '1,5 mm² mavi', 'm', String(M3.renk15), ''],
              ['3', 'Tek damarlı iletken', '1,5 mm² yeşil-sarı', 'm', String(M3.renk15), ''],
              ['4', 'Tek damarlı iletken', '2,5 mm² kahverengi / mavi / yeşil-sarı', 'm', `3 × ${M3.renk25}`, 'Priz ve özel hatlar'],
              ['5', 'Spiral (koruge) boru', '16 mm', 'm', String(up(M3.boru16, 10)), 'Sortiler'],
              ['6', 'Spiral (koruge) boru', '20 mm', 'm', String(up(M3.boru20, 10)), 'Linye, özel hat'],
              ['7', 'Buat', 'Sıva altı, kapaklı', 'adet', '12', 'Oda başı + koridor'],
              ['8', 'Ankastre kutu', 'Tekli / ikili', 'adet', String(M3.ay.n + M3.pr.n + M3.oz.n), 'Anahtar, priz, özel çıkış'],
              ['9', 'Priz', 'Topraklı, sıva altı', 'adet', String(M3.pr.n), 'Renk-seri müşteriyle seçilir'],
              ['10', 'Anahtar', 'Adi / komütatör / vavien', 'adet', '14', 'Projeye göre'],
              ['11', 'Otomatik sigorta (MCB)', 'B10 / B16 / B20…', 'adet', '12', 'Pano şemasına göre'],
              ['12', 'Kaçak akım rölesi (RCD)', '30 mA, tip A', 'adet', '2', 'Bkz. Koruma bölümü'],
              ['13', 'Dağıtım panosu', 'Sıva altı, sıralı', 'adet', '1', 'Yedek modül payı ile'],
              ['14', 'Klemens, pabuç, etiket, kelepçe', 'Uygun kesitte', 'takım', '1', 'Sarf'],
            ],
          },
        },
        {
          list: [
            'Birimi açık yaz: metre, adet, takım, makara. “1 kablo” diye yazılmış bir satır anlaşmazlık davetiyesidir.',
            'Özellik sütununa kesit, renk, tip, koruma sınıfı (IP) gibi **teknik** bilgiyi yaz; marka yazma, “eşdeğer” kavramını müşteriyle konuş.',
            'Müşterinin seçeceği kalemleri (anahtar-priz serisi, armatürler) ayrı grupla; “müşteri temin eder” ya da “bedeli ayrıca” diye işaretle.',
            'Sarf malzemesini (klemens, pabuç, kablo bağı, izole bant, dübel, alçı) unutma; küçük kalemlerin toplamı küçük değildir.',
          ],
        },
        { h: 'İşçilik süresi: adam-saat mantığı' },
        {
          p: '**Adam-saat**, bir kişinin bir saatte yaptığı iştir. İki kişi dört saatte bir işi bitiriyorsa iş 8 adam-saattir. İşçiliği tahmin etmenin en sağlam yolu, işi kalemlere bölüp her kaleme **kendi geçmiş işlerinden çıkardığın** birim süreyi uygulamaktır: sorti başına kaba iş (boru, kutu, buat), kablo çekme, ince montaj; pano montajı; test ve teslim. Sonra beklenmeyen işler (kırım sürprizleri, malzeme beklemesi, müşteri değişiklikleri) için bir pay eklersin.',
        },
        {
          table: {
            head: ['Kalem', 'Adet', 'Kaba (ah)', 'Kablo (ah)', 'İnce (ah)', 'Toplam (ah)'],
            rows: ASrows,
          },
        },
        {
          example: {
            title: 'Örnek 4: 3+1 daire işçilik süresi',
            q: 'Örnek 3’teki daire için yukarıdaki birim sürelerle (bunlar örnek değerlerdir; kendi kayıtlarınla değiştir) toplam adam-saati ve iki kişilik ekiple kaç iş günü süreceğini bul.',
            given: [`Sorti kalemleri tablodaki gibi`, `Pano montajı ${AS.pano} ah, test ve teslim ${AS.test} ah`, `Beklenmeyen işler payı %${AS.pay * 100}`, `Ekip ${AS.ekip} kişi, günde ${AS.gunSaat} saat`],
            steps: [
              `Sorti kalemleri toplamı: ${AS.satir.map((r) => fmt(r.top, 1)).join(' + ')} = ${fmt(AS.sortiTop, 1)} ah.`,
              `Pano ve test eklenince: ${fmt(AS.sortiTop, 1)} + ${AS.pano} + ${AS.test} = ${fmt(AS.ara, 1)} ah.`,
              `%${AS.pay * 100} pay: ${fmt(AS.ara, 1)} × ${fmt(1 + AS.pay, 2)} = ${fmt(AS.toplam, 1)} ah.`,
              `Ekip günde ${AS.ekip} × ${AS.gunSaat} = ${AS.ekip * AS.gunSaat} ah üretir → ${fmt(AS.toplam, 1)} / ${AS.ekip * AS.gunSaat} = ${fmt(AS.gun, 2)} gün.`,
            ],
            result: `Yaklaşık ${fmt(AS.toplam, 0)} adam-saat; iki kişiyle **${fmt(AS.gunUp, 1)} iş günü** elektrik ekibi sahada. Ama bu günler arka arkaya gelmez: sıva, alçı ve boya araya girer (bkz. iş planı). Takvimi müşteriye bu yüzden “iş günü” ve “toplam süre” olarak ayrı ver.`,
          },
        },
        { h: 'Teklif nasıl yazılır?' },
        {
          table: {
            head: ['Bölüm', 'Ne yazılır', 'Neden önemli'],
            rows: [
              ['Kapsam', 'Yapılacak işlerin listesi: sorti sayıları, pano, özel hatlar, test', 'Sonradan “bu da dahildi” tartışmasını önler'],
              ['Hariç tutulanlar', 'Kırım-sıva onarımı, boya, müşteri malzemesi, proje-onay harçları, zayıf akım', 'Müşteri neyi ayrıca ödeyeceğini baştan bilir'],
              ['Malzeme', 'Malzeme dahil mi, hangi nitelikte, müşteri seçimi kalemler', 'Fiyat farkının kaynağı genelde budur'],
              ['Süre', 'Başlama şartı, tahmini iş günü, diğer ustalara bağlı bekleme', 'Gecikmede kimin payı ne, açık olur'],
              ['Ödeme', 'Avans, ara ödeme (kaba bitince), kalan (teslimde)', 'Nakit akışın ve güvencen'],
              ['Değişiklik', 'Ek iş ve değişikliklerin yazılı onayla, birim fiyatla yapılacağı', 'Sözlü “bir priz daha” birikip kavgaya döner'],
              ['Garanti', 'İşçilik garanti süresi, malzemede üretici garantisi, kapsam dışı durumlar', 'Servis yükümlülüğünün sınırı'],
              ['Geçerlilik', 'Teklifin geçerli olduğu süre', 'Malzeme fiyatı değişirse yeniden fiyat'],
            ],
          },
        },
        {
          box: 'tip',
          text: 'Teklifte tek bir “götürü” rakam yerine **iki parça** ver: malzeme listesi ve işçilik. Altına bir de **birim fiyat** listesi ekle (ek priz sortisi, ek aydınlatma sortisi, ek özel hat, saatlik servis). Müşteri değişiklik istediğinde pazarlık değil, hesap yaparsınız.',
        },
        {
          box: 'mistake',
          text: 'Fiyatı düşük tutmak için RCD’yi, topraklamayı, test ölçümünü “isteğe bağlı” göstermek. Güvenlik kalemi pazarlık konusu değildir; teklifte zorunlu kalemlerin ayrı satırı bile olmamalı, işin doğal parçası olmalı. Müşteri “RCD istemem” derse yazılı olarak nedenini anlat; ısrar ederse o işi yapma.',
        },
      ],
    },
    // ============================================================ 6
    {
      id: 'is-plani',
      title: 'İş planı, koordinasyon ve şantiye düzeni',
      blocks: [
        {
          p: 'Elektrik tesisatı, bir binada tek başına yapılan bir iş değildir. Sıvacı, alçıcı, boyacı, mutfak ve banyo dolabı montajcısı, tesisatçı (sıhhi tesisat), parkeci… Hepsi aynı duvarlarda çalışır. Senin işin onların **arasına** doğru zamanda girmek ve onların işini bozmadan çıkmaktır. Bu yüzden iyi bir elektrikçi aynı zamanda iyi bir planlamacıdır.',
        },
        { fig: GANTT, caption: 'Tipik bir daire tadilatında iş sırası. Dolu kutular elektrik ekibinin işi, kesik çizgili kutular diğer ustaların işi; elmaslar kontrol noktaları. Süreler örnektir.' },
        { h: 'Doğru iş sırası' },
        {
          steps: [
            '**Keşif, teklif, sipariş:** Malzeme siparişini kaba işe yetecek şekilde ver; anahtar-priz gibi ince malzemeyi müşteri seçimine göre sonra sipariş edebilirsin.',
            '**Kaba iş (sıva öncesi):** Kanal açma (kırım), boru, buat, ankastre kutu, pano kutusu. Kutuların sıva yüzüne göre derinliğini sıvacıyla konuş: kutu ağzı bitmiş sıva yüzüyle aynı hizada olmalı.',
            '**Kaba kontrol:** Sıvadan önce boru güzergâhını fotoğrafla ve ölçülendir. Yapı denetimi varsa bu aşamada kontrole çağır. Sıva kapandıktan sonra borunun yerini bilmemek, ileride matkapla boruyu delmek demektir.',
            '**Sıva (diğer usta):** Kutuların ağzını kapat (kapak ya da bant); sıva harcı boruya ve kutuya dolmasın.',
            '**Kablo çekme:** Sıva kuruyunca. Çekme teliyle, renk düzenine uyarak; her buatta etiketle.',
            '**Alçı ve boya (diğer usta):** Kutulardaki kablo uçlarını kutu içine kıvır, kutuları kapat. Boyacı kutunun içine boya sürmesin.',
            '**Mutfak ve banyo dolabı:** Montaj öncesi dolapçıyla tezgah üstü prizlerin, davlumbaz ve ankastre cihaz çıkışlarının yerini birlikte işaretle.',
            '**Pano montajı:** Sigortalar, RCD’ler, bara ve klemensler; etiket. Pano kapağı en son, son boya katından sonra takılsın.',
            '**İnce montaj:** Anahtar, priz, armatür; son boya katından sonra. Böylece boya lekesi ve sökme-takma olmaz.',
            '**Test ve teslim:** Bütün ölçümler, test raporu, müşteriyle birlikte gezme, teslim dosyası.',
          ],
        },
        {
          box: 'tip',
          title: 'Koordinasyon toplantısı',
          text: 'İşin başında 15 dakikalık bir toplantı yap: müşteri, sıvacı, alçıcı, mutfakçı. Herkesin girip çıkacağı günleri bir kâğıda yaz ve telefonla fotoğrafını paylaş. Sıva gününden bir gün önce “kaba iş bitti, kontrol edildi” mesajını at. Bu küçük alışkanlık haftalarca süren suçlama zincirini önler.',
        },
        { h: 'Şantiyede düzen' },
        {
          list: [
            '**Malzeme köşesi:** Kablo makaraları, borular, kutular tek yerde; makaralar ezilmeyecek, nem almayacak şekilde.',
            '**Etiket:** Her linyenin pano ucunu ve buat uçlarını kalıcı etiketle (oda adı ve hat). Teslimde pano şemasıyla birebir eşleşmeli.',
            '**Geçici enerji:** Şantiye panosundan, RCD’li ve topraklı uzatmalarla. Uzatma kablosunu kapı arasından ezdirme, ıslak zeminde bırakma.',
            '**Açık uç bırakma:** Gün sonunda gerilim verilebilecek hiçbir iletken ucu açıkta kalmasın; uçlar izole edilip kutu içine alınsın, ilgili sigorta kilitlensin ve etiketlensin.',
            '**Temizlik:** Kırım molozunu, kablo artıklarını her gün topla. Temiz şantiye hem güvenlik hem itibar demektir.',
            '**Günlük not:** Ne yapıldı, ne eksik, hangi malzeme bitti, müşteri ne dedi. Bir satırlık not bile yeter; anlaşmazlıkta en güçlü delilin budur.',
          ],
        },
        {
          box: 'warn',
          text: 'Kanal açarken duvarın içinde başka tesisat olabileceğini unutma: su ve doğalgaz boruları, eski elektrik hatları. Kırımdan önce dedektörle tara, mevcut tesisatı ana şalterden kes ve kilitle. Taşıyıcı elemanlarda (kolon, kiriş, perde beton) **kanal açılmaz**; statik bütünlüğü bozar. Güzergâhı buna göre planla.',
        },
        {
          box: 'mistake',
          text: 'Anahtar-prizi boyadan önce takmak. Sonuç: boya lekeli kapaklar, boyacının söküp yanlış taktığı prizler ve “senin prizin çalışmıyor” telefonu. İnce montaj son boya katından sonra yapılır; zorunlu kalırsan kapakları maskeleme bandıyla kapat.',
        },
      ],
    },
    // ============================================================ 7
    {
      id: 'musteri-teslim',
      title: 'Müşteri iletişimi, teslim belgeleri, garanti ve servis',
      blocks: [
        {
          p: 'Teknik olarak kusursuz bir iş, kötü bir iletişimle kötü bir anıya dönüşebilir. Tersine, açık konuşan, yazılı çalışan, teslimde belgesini veren bir usta küçük aksaklıklarda bile müşteriyi kaybetmez. Bu kısım işin “insan” tarafıdır.',
        },
        { h: 'İletişimin altın kuralları' },
        {
          list: [
            '**Yazılı çalış:** Teklif, değişiklik, ek iş, teslim; hepsi yazılı. Mesajlaşma uygulaması bile kayıttır; önemli kararları “şunu konuştuk, şöyle yapıyoruz” diye kısa bir mesajla teyit et.',
            '**Değişiklik talebi:** Müşteri “şuraya bir priz daha” dediğinde: ne yapılacağını, ek süreyi ve birim fiyatı yaz, onayını al, sonra yap. Sözlü değişiklikler teslim günü hesapta tartışma çıkarır.',
            '**Teknik sebebi anlat:** “Olmaz” deme, “şu sebeple böyle yapıyoruz” de. Örneğin banyoda priz yerini neden değiştirdiğini bölgeler kuralıyla açıkla (bkz. **Özel yerler ve sistemler** bölümü).',
            '**Kötü haberi erken ver:** Duvardan beklenmedik bir şey çıktıysa, malzeme gecikecekse, mevcut tesisatta tehlikeli bir durum gördüysen hemen söyle.',
            '**Söz verdiğin saatte ol:** Gecikeceksen önceden haber ver. Ustalığın yarısı güvenilirliktir.',
          ],
        },
        {
          box: 'example',
          title: 'Değişiklik notu örneği',
          text: '“Tarih: … / Müşteri: … / Talep: Salon TV duvarına 2 adet ek priz sortisi ve 1 data çıkışı. / Ek malzeme ve işçilik: birim fiyat listesine göre 2 priz sortisi + 1 data sortisi. / Ek süre: yarım gün. / Onay: (müşteri imzası ya da yazılı mesaj)”. Bu kadar kısa bir not bile yeterlidir.',
        },
        { h: 'Teslim dosyası' },
        {
          table: {
            head: ['Belge', 'İçerik', 'Neden'],
            rows: [
              ['Pano şeması', 'Her sigortanın hattı, kesiti, değeri, RCD grupları; pano kapağının içine de yapıştırılır', 'Arızada ve ilave işte ilk bakılan belge'],
              ['As-built (yapıldığı gibi) çizim', 'Projeden farklı uygulanan güzergâh, buat ve sortiler işlenmiş plan', 'Duvar delerken boruyu vurmamak, sonraki ustaya bilgi'],
              ['Test raporu', 'Süreklilik, yalıtım, polarite, topraklama, çevrim empedansı, RCD sonuçları; cihaz ve tarih', 'Tesisatın teslimdeki durumunun kanıtı'],
              ['Ürün belgeleri', 'Pano, RCD, armatür, cihazların kullanım ve garanti belgeleri', 'Garanti hakkı ve doğru kullanım'],
              ['Kullanım notu', 'Ana şalter yeri, RCD test butonunun düzenli denenmesi, hangi sigorta neyi besler', 'Müşterinin kendi güvenliği'],
              ['Fotoğraf arşivi', 'Sıva öncesi boru güzergâhları, pano içi son hâl', 'Sonradan yapılacak her işte çok değerli'],
            ],
          },
        },
        {
          steps: [
            'Teslimden önce bütün ölçümleri yap ve raporu doldur.',
            'Müşteriyle birlikte her odayı gez: her prizi test cihazıyla göster, her anahtarı çalıştır.',
            'Panonun önünde ana şalteri, RCD’leri ve sigortaların hangi hattı beslediğini anlat. RCD test butonuna birlikte bas.',
            'Teslim dosyasını ver; bir nüshasını (ya da fotoğrafını) kendin sakla.',
            'Teslim tutanağını imzalat: yapılan işler, açık kalan eksikler (varsa) ve tamamlanma tarihi.',
          ],
        },
        { h: 'Garanti ve servis' },
        {
          p: 'Garanti iki parçadır: **malzeme garantisi** üreticinindir, sen yalnızca garanti belgesini müşteriye iletirsin ve arızada süreci yönetirsin. **İşçilik garantisi** senindir: yaptığın bağlantının gevşemesi, yanlış bağlanan bir hat, eksik sıkılmış bir klemens. Süresini ve kapsamını teklifte yaz; kapsam dışı durumları da yaz (müşterinin sonradan yaptırdığı müdahaleler, aşırı yükleme, doğal afet, şebeke kaynaklı aşırı gerilimler gibi). Garanti süresi içinde çağrıldığında hızlı dönmek, bir sonraki işin reklamıdır.',
        },
        {
          box: 'tip',
          text: 'Teslimden birkaç hafta sonra kısa bir “her şey yolunda mı?” mesajı at. Bağlantılar ilk yük döngülerinde oturur; büyük yük çeken hatların (ocak, klima) klemenslerini ilk kontrol ziyaretinde tork tornavidayla yeniden kontrol etmek iyi bir alışkanlıktır. Bu ziyaret çoğu zaman yeni bir işe de dönüşür.',
        },
        {
          box: 'mistake',
          text: 'Pano şemasını “sonra getiririm” deyip hiç getirmemek. Beş yıl sonra başka bir usta, hangi sigortanın neyi beslediğini bilmeden canlı bir hatta çalışabilir. Şema olmadan teslim, eksik teslimdir.',
        },
      ],
    },
    // ============================================================ 8
    {
      id: 'etik-gelisim',
      title: 'Etik, iş güvenliği sorumlulukları ve kendini geliştirme',
      blocks: [
        {
          p: 'Elektrik işi, hatası gözle görülmeyen ama sonucu can alabilen bir iştir. Duvarın içine kapattığın her bağlantı, yıllarca kimsenin görmeyeceği bir sözdür. Bu yüzden meslek ahlakı burada süs değil, **işin kendisidir**.',
        },
        { h: 'Pazarlığa açık olmayan üç kural' },
        {
          list: [
            '**Güvenlikten taviz yok:** Topraklamasız priz, RCD’siz ıslak hacim, kesitine göre büyük sigorta, toprağı nötre köprülemek, RCD’yi iptal etmek… Bunları müşteri istese de yapma. Nedenini anlat; ısrar ederse işi bırak. Bu tür kestirmelerin sonucu yangın ya da elektrik çarpmasıdır ve sorumluluğu sana kalır.',
            '**Yetki dışı iş yok:** Sayaç öncesi, mühürlü bölüm, orta gerilim, yetkin olmayan proje imzası. “Bir kerelik” diye başlayan yetki dışı işler mesleği bitirir.',
            '**Sahte belge yok:** Ölçmediğin değeri rapora yazma, görmediğin işi imzalama, başkasının imzasını kullanma. Kâğıt üzerindeki her rakamın arkasında bir ölçüm olmalı.',
          ],
        },
        {
          box: 'warn',
          text: 'Eski bir tesisatta tehlikeli bir durum gördüğünde (yanık klemens, topraksız metal gövde, iptal edilmiş RCD, aşırı büyük sigorta) iş kapsamında olmasa bile müşteriye **yazılı olarak** bildir. Gerekirse o devreyi enerjisiz bırak. Görüp susmak, sonradan “bilmiyordum” diyememek demektir.',
        },
        { h: 'İş güvenliği: kimin sorumluluğu ne?' },
        {
          table: {
            head: ['Taraf', 'Genel sorumluluk', 'Elektrik işinde örnek'],
            rows: [
              ['İşveren (sen, ekip çalıştırıyorsan)', 'Riskleri değerlendirmek, önlem almak, eğitim vermek, uygun ekipman sağlamak, sağlık gözetimi', 'Yalıtımlı aletler, KKD, kilitleme seti, test cihazı; çırağa eğitim'],
              ['Çalışan', 'Eğitime uygun çalışmak, ekipmanı doğru kullanmak, tehlikeyi bildirmek', 'Gerilim yokluğunu ölçmeden çalışmamak, eldiven ve gözlük kullanmak'],
              ['Ana yüklenici / şantiye', 'Ortak alanlardaki güvenlik ve koordinasyon', 'Şantiye panosu, iskele, ortak çalışma izni'],
              ['Müşteri / bina yönetimi', 'Bilgi vermek, erişimi sağlamak', 'Ana şalterin yeri, ortak alan kesintisi izni'],
            ],
          },
        },
        {
          p: 'İş sağlığı ve güvenliği mevzuatı, işvereni risk değerlendirmesi yapmak, çalışanları eğitmek ve gerekli önlemleri almakla yükümlü tutar; çalışanı da bu kurallara uymakla. Yanında bir çırak bile çalıştırıyorsan işveren sensin. Yükümlülüklerin ayrıntısı (risk değerlendirmesi, iş güvenliği uzmanı, işyeri hekimi hizmeti, eğitim saatleri) işyerinin tehlike sınıfına ve çalışan sayısına göre değişir; güncel mevzuattan ve bir iş güvenliği uzmanından destek al. Sahadaki uygulamalar için bkz. **İş güvenliği ve ilk yardım** bölümü.',
        },
        {
          steps: [
            'Her işe başlamadan önce 5 dakikalık bir “ne yapacağız, tehlike ne, kim neyi keser” konuşması yap.',
            'Beş altın kuralı uygula: ayır, tekrar kapanmaya karşı kilitle, gerilim yokluğunu doğrula, topraklayıp kısa devre et (gerekiyorsa), yakındaki gerilimli parçaları kapat.',
            'Çırağı gerilimli işe sokma; önce izleyip anlatmasını iste, sonra gözetiminde yapsın.',
            'Kaza ya da ramak kala olayı ekiple konuş; suçlu aramadan nedenini bul ve önlemi uygula.',
          ],
        },
        { h: 'Kendini geliştirme: mesleğin geleceği' },
        {
          p: 'Elektrik tesisatı son yıllarda hızla değişiyor. Bugün bir konutta yalnız lamba ve priz yok: elektrikli araç şarj ünitesi, çatı güneş enerjisi (FV) sistemi ve depolama, ısı pompası, akıllı ev otomasyonu, data ağı. Bu işleri bilen usta hem daha çok iş bulur hem de daha iyi kazanır.',
        },
        {
          table: {
            head: ['Alan', 'Öğrenilecekler', 'Nereden başlanır'],
            rows: [
              ['Elektrikli araç şarjı', 'Şarj modları, DC kaçak akım algılama, yük yönetimi, bağlantı gücü', 'Özel yerler bölümü, üretici eğitimleri, ilgili standartlar'],
              ['Güneş enerjisi (FV)', 'DC tarafı güvenliği, evirici, topraklama, yıldırım koruma, bağlantı süreci', 'Meslek odası ve mesleki eğitim kursları'],
              ['Akıllı ev ve otomasyon', 'Röle modülleri, bus sistemleri, kablosuz protokoller, ağ temelleri', 'Zayıf akım bölümü, uygulamalı atölye'],
              ['Ölçüm ve test', 'Tesisat test cihazı kullanımı, rapor yazma', 'Test bölümü, cihaz eğitimleri'],
              ['Enerji verimliliği', 'LED dönüşümü, kompanzasyon, tüketim analizi', 'Tablolar bölümündeki hesap araçları'],
            ],
          },
        },
        {
          list: [
            'Yılda en az bir eğitime katıl: meslek odası, mesleki eğitim merkezi, üretici teknik eğitimleri.',
            'Yeni bir işi ilk kez yapacaksan bilen biriyle birlikte yap; ilk FV ya da şarj kurulumunu yalnız yapma.',
            'Kendi işlerini fotoğrafla ve kaydet; bir yıl sonra geriye bakınca nerede geliştiğini görürsün.',
            'Çırak yetiştir: anlatmak, bildiğini düzenler. Mesleğin geleceği senin yetiştirdiğin ustadır.',
          ],
        },
        {
          box: 'history',
          text: 'Eskiden “elektrikçi” denince akla sigorta değiştiren, kablo ekleyen biri gelirdi. Bugün aynı usta bir dairede yirmi devreyi, iki kaçak akım rölesini, bir şarj ünitesini ve bir ağ dolabını tasarlayıp test ediyor. Meslek büyüdü; onunla birlikte büyümek de ustanın elinde.',
        },
      ],
    },
    // ============================================================ 9
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Yönetmelik bağlayıcıdır; standart “nasıl yapılır” der; proje bunların o binaya uygulanmış hâlidir. Kesin hükmü her zaman **güncel sürümden** kontrol et.',
            'Dağıtım şirketi şebeke, bağlantı, sayaç ve enerji vermeden; belediye ve yapı denetimi ruhsat ve uygulama denetiminden; EMO mühendislerin meslek ve yetki belgelerinden sorumludur.',
            'Çırak → kalfa → usta yolu mesleki eğitim belgeleriyle; teknisyen → tekniker → mühendis yolu okulla ilerler. Yetki sınırlarını EMO ve güncel mevzuattan öğren.',
            'Süreç: keşif → proje → onay → kaba → ince → test → başvuru → kontrol-kabul → enerji → teslim dosyası.',
            'Metraj: sorti say; rota = yatay + düşey; uç payı ve %5–10 fire ekle; tek damarlıda rota × iletken sayısı.',
            'İşçilik adam-saatle tahmin edilir; birim süreleri kendi işlerinden çıkar, beklenmeyenler için pay ekle.',
            'Teklif: kapsam, hariç tutulanlar, malzeme, süre, ödeme, değişiklik, garanti, geçerlilik. Değişiklikler yazılı.',
            'İş sırası: kaba iş sıvadan önce, kablo sıvadan sonra, ince montaj son boyadan sonra; diğer ustalarla koordinasyon şart.',
            'Teslim dosyası: pano şeması, as-built çizim, test raporu, ürün belgeleri, kullanım notu, fotoğraf arşivi.',
            'Güvenlikten taviz, yetki dışı iş ve sahte belge yok. Kendini yeni teknolojilerle geliştir.',
          ],
        },
        {
          check: [
            { q: 'Yönetmelik ile standart arasındaki fark nedir?', a: 'Yönetmelik devletin bağlayıcı kuralıdır; standart teknik “nasıl yapılır” belgesidir. Yönetmelik bir standarda atıf yaptığında o standart da fiilen bağlayıcı olur.' },
            { q: 'Sayaç öncesi bir bağlantıda gevşeklik gördün. Ne yaparsın?', a: 'Dokunmazsın; sayaç öncesi dağıtım şirketinin sorumluluğundadır. Müşteriye bildirir, dağıtım şirketinin arıza hattına haber verilmesini sağlarsın.' },
            { q: `Buat ${fmt(M1.buatH, 2)} m, priz ${fmt(M1.prizH, 2)} m yükseklikte; buat prizden yatayda 2 m uzakta. Rota kaç metredir?`, a: `2 + (${fmt(M1.buatH, 2)} − ${fmt(M1.prizH, 2)}) = ${fmt(2 + M1.buatH - M1.prizH, 2)} m. Üzerine uç payları ve fire eklenir.` },
            { q: 'İki kişilik ekip bir işi 3 günde (günde 8 saat) bitirdi. İş kaç adam-saattir?', a: '2 × 3 × 8 = 48 adam-saat.' },
            { q: 'Teklifte “hariç tutulanlar” bölümüne neler yazılır? İki örnek ver.', a: 'Örneğin kırım-sıva onarımı ve boya, müşterinin temin edeceği armatürler, proje-onay harçları, zayıf akım işleri. Amaç, müşterinin ayrıca ne ödeyeceğini baştan bilmesidir.' },
            { q: 'Anahtar ve prizler neden son boya katından sonra takılır?', a: 'Boya lekesini, boyacının söküp yanlış takmasını ve sökme-takma işçiliğini önlemek için. Zorunluysa kapaklar bantla korunur.' },
            { q: 'As-built çizim nedir, neden verilir?', a: 'Tesisatın gerçekte yapıldığı hâlini (projeden sapmalar dahil) gösteren çizimdir. Sonradan duvar delen ya da ilave yapan kişinin boruyu vurmaması ve hatları bulabilmesi için verilir.' },
            { q: 'Müşteri maliyet düşsün diye banyo hattındaki RCD’nin konmamasını istiyor. Ne yaparsın?', a: 'Kabul etmezsin. RCD’nin hayat kurtaran bir koruma olduğunu ve kuralın bunu istediğini yazılı olarak açıklarsın; ısrar ederse o işi yapmazsın. Güvenlik kalemi pazarlık konusu değildir.' },
            { q: 'Bir yetki belgesinin hangi güç sınırına kadar geçerli olduğunu nereden öğrenirsin?', a: 'EMO’dan ve ilgili yönetmeliğin güncel sürümünden. Sınırlar zaman içinde değişmiştir; ezbere ya da kulaktan dolma bilgiyle karar verilmez.' },
          ],
        },
      ],
    },
  ],
};
