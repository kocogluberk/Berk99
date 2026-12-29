// Uçuş okulu: elle uçuştan kodla otonom göreve. Elle adımlar kumandayla, kod adımları görev motoruyla koşulur;
// koşullar canlı denetlenir. Çözümler ve örnek uçuşlar tests/school-drone.test.js içinde doğrulanır.
import { make, emptyProgram } from '../blockcode/blocks.js';
import { MISSIONS, SCENERY, box, ring, tree } from '../drone/mission.js';
import { qEuler } from '../drone/dynamics.js';

const D = (t, a) => make('drone', t, a);
const V = (v) => D('deger', { v });
const cmp = (a, op, b) => D('karsilastir', { a, op, b });
const calc = (a, op, b) => D('hesap', { a, op, b });
const prog = (start, o = {}) => ({ ...emptyProgram('drone'), ...o, start });

const n0 = (v) => String(Math.round(v));
const n1 = (v) => v.toFixed(1).replace('.', ',');
const HOME = { X: 0, Y: 0, r: 1, kind: 'home' };
const mark = (X, Y, label, r = 1.5) => ({ X, Y, r, kind: 'photo', label });
const target = (X, Y, r = 1.5) => ({ X, Y, r, kind: 'target' });
const far = SCENERY.filter((o) => Math.hypot(o.x, o.z) > 15);
const scene = (pads, obs = [], o = {}) => ({ limit: 90, obstacles: () => [...obs, ...far], pads: [HOME, ...pads], ...o });

const FLY = ['kalkis', 'git', 'hiz', 'bekle', 'in', 'evedon'];
const TURN = ['ileri', 'don'];
const LOOP = ['tekrar', 'surece', 'eger', 'egerdegil', 'cik', 'karsilastir', 'mantik', 'degil'];
const VARS = ['ata', 'artir', 'deger', 'hesap'];

const landed = { t: 'Drone indi, motorlar kapandı', live: true, f: (x) => x.landed };
const crashed = (x) => x.crashed && `Kaza: ${x.crashed}. Baştan düğmesiyle yeniden dene.`;
/** Noktalardan geçiş: x.mem.seen kümesine yazar */
const visit = (pts, r = 2, h = 1) => (x) => {
  const S = (x.mem.seen ||= new Set());
  pts.forEach(([X, Y], i) => x.h > h && x.d(X, Y) < r && S.add(i));
};
const seen = (n, name = 'İşaret') => ({ t: `${n} işaretin üstünden geçildi`, f: (x) => (x.mem.seen?.size || 0) >= n, v: (x) => `${x.mem.seen?.size || 0} / ${n}` });
/** Bir koşul kesintisiz sürdüğü süre (s): x.mem[k] */
const hold = (k, ok) => (x, dt) => {
  x.mem[k] = ok(x) ? (x.mem[k] || 0) + dt : 0;
};

const P4 = [[7, 0], [0, 7], [-7, 0], [0, -7]];
const SQ = [[8, 0], [8, 8], [0, 8], [0, 0]];
const GRID = [[6, 0], [6, 8], [6, 16], [14, 0], [14, 8], [14, 16]];
const HEAT = { x0: 0, x1: 20, y0: 4, y1: 20 };

export const DRONE_SCHOOL = {
  id: 'drone',
  title: 'Uçuş okulu',
  desc: 'Önce kumandayla uçmayı, sonra aynı işi kodla yaptırmayı öğren. Hedefler sen uçarken denetlenir.',
  preset: 'f450',
  chapters: [
    // ------------------------------------------------------------------ 1
    {
      id: 'elle', title: 'Kumandayla uç', en: 'Fly by hand', icon: 'sliders',
      steps: [
        {
          id: 'aski', kip: 'el', mode: 'pos', title: 'Kalk ve havada kal', en: 'Take off and hover',
          scene: scene([]),
          goal: 'Kalk ve 2–5 m yükseklikte 5 saniye pistin üstünde kal.',
          text: [
            { p: 'Dört motor aynı hızda dönünce hava aşağı itilir, drone yukarı kalkar. İtki tam **ağırlığa eşit** olunca drone havada asılı kalır. Buna **askı** denir.' },
            { p: 'Uçuş kartı bu dengeyi saniyede yüzlerce kez düzeltir. Sen **Konum tut** kipindesin: çubukları bırakınca drone olduğu yerde durur.' },
            { table: { head: ['Kumanda', 'Klavye', 'Ne yapar'], rows: [['Sol çubuk ↑ ↓', 'W S', 'yükselir, alçalır (gaz)'], ['Sol çubuk ← →', 'A D', 'burnunu döndürür (yaw)'], ['Sağ çubuk ↑ ↓', '↑ ↓', 'ileri, geri gider (pitch)'], ['Sağ çubuk ← →', '← →', 'yana gider (roll)']] } },
            { box: 'tip', text: '**Kalkış** düğmesi motorları çalıştırır ve 3 m’ye çıkar. Sonra kumandaya dokunma, drone’un kendi durduğunu gör.' },
          ],
          each: hold('t', (x) => x.h > 2 && x.h < 5 && x.d(0, 0) < 2),
          checks: [
            { t: '2 m yüksekliğe çıkıldı', f: (x) => x.h > 2, v: (x) => `${n1(x.h)} m` },
            { t: '5 saniye pistin üstünde kalındı', f: (x) => x.mem.t >= 5, v: (x) => `${n1(Math.min(5, x.mem.t || 0))} s` },
          ],
          fail: crashed,
          hints: ['Kalkış düğmesine ya da T tuşuna bas ve bekle.', 'Drone kaydıysa sağ çubukla (ok tuşları) pistin üstüne getir.'],
          after: 'Gösterge şeridindeki **gaz** değerine bak: askıda gaz sabit kalır. Bu değer ne kadar düşükse motorların manevra için o kadar çok gücü vardır.',
        },
        {
          id: 'dort', kip: 'el', mode: 'pos', title: 'Dört yöne git', en: 'Fly in four directions',
          scene: scene(P4.map(([X, Y], i) => mark(X, Y, i + 1))),
          goal: 'Burnunu çevirmeden dört işaretin üstünden geç.',
          text: [
            { p: 'Drone gitmek istediği yöne **eğilir**. Eğilince itkinin bir bölümü yana döner ve drone o yöne çekilir. Durmak için ters yöne eğilir.' },
            { p: 'Dört işaret pistin önünde, solunda, arkasında ve sağında. Yalnız **sağ çubuğu** (ok tuşlarını) kullan: ileri, geri, sola, sağa.' },
            { box: 'note', title: 'Çubuk hız verir', text: 'Konum tut kipinde çubuk gidilecek yeri değil **hızı** söyler. İşarete varmadan biraz önce bırak, drone yavaşlayarak dursun.' },
          ],
          each: visit(P4, 2),
          checks: [seen(4), { t: 'Burun yönü 40°’den az değişti', live: true, f: (x) => Math.abs(x.turn || 0) < 40, v: (x) => `${n0(Math.abs(x.turn || 0))}°` }],
          fail: crashed,
          hints: ['Önce Kalkış. Sonra ↑ ile 1 numaraya git ve bırak.', 'Üstten kamerasıyla işaretlere uzaklığı daha iyi görürsün (C tuşu).'],
          after: 'Drone dönmeden her yöne gidebilir. Robot araba ise yana gitmek için önce dönmek zorundadır.',
        },
        {
          id: 'burun', kip: 'el', mode: 'pos', title: 'Burnunu çevir', en: 'Turn the nose',
          scene: scene([]),
          goal: 'Pistin üstünde kalarak sağa tam bir tur dön.',
          text: [
            { p: 'Pervaneler dönerken gövdeyi ters yöne döndürmeye çalışır. Bu yüzden motorların ikisi saat yönünde, ikisi ters yönde döner ve etkileri birbirini götürür.' },
            { p: 'Uçuş kartı bir çifti hızlandırıp öbürünü yavaşlatınca denge bozulur ve drone olduğu yerde döner. Toplam itki aynı kaldığı için yükseklik değişmez.' },
            { p: 'Kalk ve **D** tuşunu (sol çubuk sağa) tam bir tur bitene kadar basılı tut.' },
          ],
          checks: [
            { t: 'Sağa 350° dönüldü', f: (x) => x.turn >= 350, v: (x) => `${n0(x.turn || 0)}°` },
            { t: 'Pistten 3 m’den çok uzaklaşılmadı', live: true, f: (x) => x.d(0, 0) < 3, v: (x) => `${n1(x.d(0, 0))} m` },
          ],
          fail: crashed,
          hints: ['Dönerken sağ çubuğa dokunma.'],
          after: 'Yaw, dört hareketin en yavaşıdır. İtki farkından değil, pervanelerin küçük dönme tepkisinden doğar.',
        },
        {
          id: 'ters', kip: 'el', mode: 'pos', title: 'Burun sana dönükken', en: 'Nose-in flying',
          scene: scene([mark(-8, 6, 1), mark(-8, -6, 2)]),
          goal: 'Burnunu 180° çevir, sonra iki işaretin üstünden geç.',
          text: [
            { p: 'Burun sana dönükken **sağ ve sol yer değiştirir**. Sağ çubuğu sağa itersen drone kendi sağına, yani sana göre sola gider. Acemilerin en çok kaza yaptığı durum budur.' },
            { p: 'Çubukların yönü her zaman **drone’a göredir**. Kendini kokpitte otururken düşün.' },
            { box: 'tip', text: 'Karıştırdığın anda çubukları bırak. Konum tut kipinde drone durur ve düşünecek zamanın olur.' },
          ],
          each: (x) => {
            if (Math.abs(Math.abs(x.turn || 0) - 180) < 35) x.mem.back = true;
            if (x.mem.back) visit([[-8, 6], [-8, -6]], 2)(x);
          },
          checks: [{ t: 'Burun geriye döndü', f: (x) => x.mem.back, v: (x) => `${n0(Math.abs(x.turn || 0))}°` }, seen(2)],
          fail: crashed,
          hints: ['Kalkıştan sonra D’yi burun arkaya bakana kadar tut.', 'Takip kamerası drone’un arkasına geçer. Zorlaştırmak için Serbest kamerayı seç: o zaman drone’a yerden bakarsın.'],
          after: 'FPV gözlüğüyle uçanlar bu sorunu yaşamaz, çünkü kamera hep burnun baktığı yönü gösterir.',
        },
        {
          id: 'inis', kip: 'el', mode: 'pos', title: 'Yumuşak iniş', en: 'Soft landing',
          scene: scene([target(9, 5, 1.6)]),
          goal: 'Hedef pistin ortasına 1,2 m’den yakın ve yavaşça in.',
          text: [
            { p: 'İnişte acele edilmez. Önce hedefin üstüne gel ve **dur**, sonra alçal. Yan yana hareket ederken yere değen drone devrilir.' },
            { p: '**İn** düğmesi drone’u bulunduğu yere indirir. Yer yakınında pervanelerin havası zeminden geri döner ve drone sanki yastığa oturur. Buna **yer etkisi** denir.' },
            { box: 'warn', title: 'Pervane akımı', text: 'Hızlı ve dik alçalan drone kendi pervane rüzgârının içine düşer ve titreyerek itki kaybeder. Alçalma hızı bu yüzden sınırlıdır.' },
          ],
          checks: [
            { t: 'Hedefe 1,2 m’den yakın', live: true, f: (x) => x.d(9, 5) < 1.2, v: (x) => `${n1(x.d(9, 5))} m` },
            { t: 'Yere değme hızı 1 m/s’den az', live: true, f: (x) => x.touch != null && x.touch < 1, v: (x) => (x.touch == null ? '' : `${n1(x.touch)} m/s`) },
            landed,
          ],
          fail: crashed,
          hints: ['Üstten kamerasını seç, drone’u hedefin ortasına getir ve bekle.', 'Durduğundan emin olunca İn düğmesine ya da L tuşuna bas.'],
          after: 'Yere değince uçuş kartı dikey hızın sıfırlandığını anlar ve motorları kapatır.',
        },
        {
          id: 'ruzgar', kip: 'el', mode: 'alt', modes: ['alt', 'pos'], title: 'Rüzgârda iki kip', en: 'Two modes in wind', wind: { speed: 4, dir: 270, gust: 0.2 },
          scene: scene([]),
          goal: 'İrtifa kipinde rüzgârın drone’u sürüklediğini gör. Sonra konum kipine geçip pistin üstünde 5 saniye kal.',
          text: [
            { p: '**İrtifa tut** kipinde uçuş kartı yalnız yüksekliği bilir. Basınç sensörü (barometre) yatay konumu ölçemez. Rüzgâr esince drone onunla birlikte gider.' },
            { p: '**Konum tut** kipinde GPS devreye girer. Drone kaydığını görür ve rüzgâra karşı eğilerek yerinde durur.' },
            { table: { head: ['Kip', 'Ne tutar', 'Hangi sensör'], rows: [['Akro', 'dönüş hızını', 'jiroskop'], ['Açı', 'eğimi', 'jiroskop + ivmeölçer'], ['İrtifa', 'yüksekliği', 'barometre'], ['Konum', 'yeri ve yüksekliği', 'GPS + pusula + barometre']] } },
          ],
          each: (x, dt) => {
            if (x.mode === 'alt' && x.h > 1.5 && x.d(0, 0) > 5) x.mem.drift = true;
            hold('t', (y) => y.mem.drift && y.mode === 'pos' && y.h > 1.5 && y.d(0, 0) < 2)(x, dt);
          },
          checks: [
            { t: 'İrtifa kipinde 5 m sürüklendi', f: (x) => x.mem.drift, v: (x) => `${n1(x.d(0, 0))} m` },
            { t: 'Konum kipinde 5 s pist üstünde', f: (x) => x.mem.t >= 5, v: (x) => `${n1(Math.min(5, x.mem.t || 0))} s` },
          ],
          fail: crashed,
          hints: ['Kalktıktan sonra hiçbir şeye dokunma ve sürüklenmesini bekle.', 'Sonra KONUM kipini seç (4 tuşu) ve ok tuşlarıyla piste dön.'],
          after: 'Konum kipinde dururken drone’un rüzgâra doğru hafifçe eğik kaldığını görürsün. O eğim, rüzgârı dengeleyen yatay itkidir.',
        },
        {
          id: 'aci', kip: 'el', mode: 'angle', modes: ['angle', 'alt'], title: 'Gazı sen tut', en: 'Hold the throttle yourself',
          scene: scene([]),
          goal: 'Açı kipinde 1–10 m yükseklikte 6 saniye havada kal.',
          text: [
            { p: 'Şimdiye kadar yüksekliği uçuş kartı tuttu. **Açı** kipinde gaz tamamen sende: itki ağırlıktan azsa drone düşer, fazlaysa yükselir.' },
            { p: 'Askı gazını bul ve onun çevresinde **küçük** düzeltmeler yap. Drone yükselmeye başlayınca hemen kıs, çünkü hız birikir ve etkisi gecikmeli görünür.' },
            { box: 'tip', text: 'Klavyede W ve S gazı yavaşça artırır, azaltır; bırakınca gaz olduğu yerde kalır. Kısa kısa dokun.' },
          ],
          each: hold('t', (x) => x.mode === 'angle' && x.h > 1 && x.h < 10),
          checks: [{ t: 'Açı kipinde 6 s havada', f: (x) => x.mem.t >= 6, v: (x) => `${n1(Math.min(6, x.mem.t || 0))} s` }],
          fail: crashed,
          hints: ['Silahla düğmesine bas, W ile gazı askı değerine kadar yavaşça artır. Göstergede “gaz” yaklaşık %40–50 olunca kalkar.', 'Zorlanırsan önce İRT kipinde kalk, 5 m’ye çık, sonra AÇI kipine geç. Uçuş kartı gazı askı değerinden başlatır.'],
          after: 'İrtifa kipindeki uçuş kartı da aynısını yapar: yüksekliğe ve dikey hıza bakıp gazı düzeltir. Sen gözünle, o barometreyle ölçer.',
        },
      ],
    },
    // ------------------------------------------------------------------ 2
    {
      id: 'kod', title: 'İlk görev programı', en: 'First mission program', icon: 'code',
      steps: [
        {
          id: 'kalkin', title: 'Kalk, bekle, in', en: 'Take off, wait, land', scene: scene([]),
          goal: 'Program 3 m’ye çıksın, 3 saniye beklesin ve insin.',
          text: [
            { p: 'Şimdi kumandayı programa veriyorsun. Komutlar yukarıdan aşağıya çalışır. **kalk** ve **git** gibi uçuş komutları iş bitene kadar programı bekletir: drone 3 m’ye varmadan sonraki satıra geçilmez.' },
            { p: 'Bu, robotun **ileri git** komutundan farklıdır. Orada komut motoru çalıştırıp hemen geçerdi.' },
          ],
          only: ['kalkis', 'bekle', 'in'], start: prog([D('kalkis', { h: 3 })]),
          each: hold('t', (x) => x.h > 2.6),
          checks: [
            { t: '3 m yüksekliğe çıkıldı', f: (x) => x.h > 2.6, v: (x) => `${n1(x.h)} m` },
            { t: 'Havada 3 s beklendi', f: (x) => (x.mem.best = Math.max(x.mem.best || 0, x.mem.t || 0)) >= 3, v: (x) => `${n1(Math.min(3, x.mem.best || 0))} s` },
            landed,
          ],
          fail: crashed,
          hints: ['kalk → 3 saniye bekle → in.'],
          sol: prog([D('kalkis', { h: 3 }), D('bekle', { s: 3 }), D('in')]),
          after: 'Programda “in” yoksa drone görev bitince havada asılı kalır ve pili bitene kadar bekler.',
        },
        {
          id: 'git', title: 'Koordinata uç', en: 'Fly to a coordinate', scene: scene([target(10, 6), mark(10, 0, 'D', 1), mark(0, 6, 'K', 1)]),
          goal: 'Hedef pistin (doğu 10 m, kuzey 6 m) ortasına in.',
          text: [
            { p: 'Görev kodu yeri **metreyle** söyler. Kalkış pisti (0, 0) noktasıdır. Birinci sayı **doğuya**, ikinci sayı **kuzeye** kaç metre gidileceğidir. Batı ve güney eksi yazılır.' },
            { table: { head: ['Nokta', 'doğu', 'kuzey'], rows: [['Kalkış pisti', '0', '0'], ['D işareti', '10', '0'], ['K işareti', '0', '6'], ['Hedef', '10', '6']] } },
            { p: 'Üçüncü sayı yüksekliktir. Hedefin üstünde önce alçalırsan daha isabetli inersin.' },
          ],
          only: FLY, start: prog([D('kalkis', { h: 3 }), D('git', { x: 10, y: 0, h: 3 }), D('in')]),
          checks: [{ t: 'Hedefe 1,5 m’den yakın', live: true, f: (x) => x.d(10, 6) < 1.5, v: (x) => `${n1(x.d(10, 6))} m` }, landed],
          fail: crashed,
          hints: ['Kuzey değeri 0 kalırsa drone D işaretine iner. Hedefin kuzey değeri kaç?', 'git: doğu 10, kuzey 6, yükseklik 3.'],
          sol: prog([D('kalkis', { h: 3 }), D('git', { x: 10, y: 6, h: 3 }), D('bekle', { s: 1 }), D('in')]),
          after: 'Drone tam ortaya inmedi, çünkü GPS konumu biraz şaşar. Simülatörde bu hata 1 m kadardır, gerçekte birkaç metre olabilir. İsabetli iniş isteyen drone’lar kamerayla yerdeki işareti de izler.',
        },
        {
          id: 'goreli', title: 'İleri git ve dön', en: 'Move and turn', scene: scene([target(10, 8, 2), mark(10, 0, 1, 1)], [box(5, 5, 4, 5, 6, 'Bina')]),
          goal: 'Koordinat yazmadan, yalnız “ilerle” ve “dön” ile binanın çevresinden dolaş ve hedefe in.',
          text: [
            { p: '**Burun yönünde ilerle** ve **dön** komutları drone’un o anki yerine ve yönüne göre çalışır. Koordinat bilmen gerekmez.' },
            { p: 'Drone kalkarken burnu **doğuya** bakar. 10 m ilerleyince 1 numaralı işaretin üstünde olur. Hedef oradan 8 m kuzeyde, yani drone’un **solunda**.' },
            { box: 'note', text: 'Göreli komutlarda hatalar birikir: her adım öncekinin bittiği yerden başlar. Koordinatla uçunca bu olmaz.' },
          ],
          only: ['kalkis', ...TURN, 'bekle', 'in'], start: prog([D('kalkis', { h: 3 }), D('ileri', { m: 10 }), D('in')]),
          checks: [{ t: 'Hedefe 2 m’den yakın', live: true, f: (x) => x.d(10, 8) < 2, v: (x) => `${n1(x.d(10, 8))} m` }, landed],
          fail: crashed,
          hints: ['İlerledikten sonra 90° sola dön, sonra 8 m daha ilerle.'],
          sol: prog([D('kalkis', { h: 3 }), D('ileri', { m: 10 }), D('don', { d: 90, y: 'sol' }), D('ileri', { m: 8 }), D('bekle', { s: 1 }), D('in')]),
          after: 'Aynı rotayı 90° döndürülmüş bir sahada uçurmak istersen göreli program hiç değişmez. Koordinatlı programda bütün sayılar değişir.',
        },
        {
          id: 'kare', title: 'Döngüyle kare', en: 'Square with a loop', scene: scene(SQ.slice(0, 3).map(([X, Y], i) => mark(X, Y, i + 1))),
          goal: '“tekrarla” ile üç işaretin üstünden geçen bir kare uç ve piste in.',
          text: [
            { p: 'Karenin dört kenarında aynı iki iş vardır: ilerle ve dön. Bunları bir kez yaz, döngüye dört kez yaptır.' },
            { p: 'İşaretler pistin doğusunda ve kuzeyinde. Doğuya bakan drone kareyi bu tarafta çizmek için her köşede **sola** dönmelidir.' },
          ],
          only: ['kalkis', ...TURN, 'tekrar', 'bekle', 'in'],
          start: prog([D('kalkis', { h: 3 }), D('tekrar', { n: 4, b: [D('ileri', { m: 8 })] }), D('in')]),
          each: visit(SQ.slice(0, 3), 1.8),
          checks: [{ t: '“tekrarla” kullanıldı', f: (x) => x.uses('tekrar', /\b(for|while)\b/) }, seen(3), { t: 'Piste 1,5 m’den yakın', live: true, f: (x) => x.mem.seen?.size >= 3 && x.d(0, 0) < 1.5, v: (x) => `${n1(x.d(0, 0))} m` }, landed],
          fail: crashed,
          hints: ['Döngünün içine ikinci bir blok koy: 90° sola dön.'],
          sol: prog([D('kalkis', { h: 3 }), D('tekrar', { n: 4, b: [D('ileri', { m: 8 }), D('don', { d: 90, y: 'sol' })] }), D('in')]),
          after: 'Kenarı 8’den 12’ye çıkarmak için tek sayı yeter. Dört ayrı “git” yazsaydın sekiz sayıyı değiştirmen gerekirdi.',
        },
      ],
    },
    // ------------------------------------------------------------------ 3
    {
      id: 'dongu', title: 'Değişken ve tarama', en: 'Variables and scanning', icon: 'list',
      steps: [
        {
          id: 'basamak', title: 'Yükselen halkalar', en: 'Rising hoops',
          scene: scene([], [ring(1, 5, 0, 2, 0), ring(2, 11, 0, 3, 0), ring(3, 17, 0, 4, 0), ring(4, 23, 0, 5, 0)]),
          goal: 'Değişken kullanarak dört halkanın hepsinden geç ve in.',
          text: [
            { p: 'Halkalar 6 m aralıkla dizili ve her biri öncekinden 1 m yüksek. Dört halka için ayrı ayrı sayı yazmak yerine **değişken** kullan.' },
            { p: '**x** doğu konumunu, **h** yüksekliği tutsun. Döngünün her turunda önce halkanın önüne aynı yükseklikte gel, içinden geç, sonra **x**’i 6, **h**’yi 1 artır.' },
            { table: { head: ['Tur', 'x', 'h', 'Uçuş'], rows: [['1', '2', '2', '(2, 0) → (8, 0)'], ['2', '8', '3', '(8, 0) → (14, 0)'], ['3', '14', '4', '(14, 0) → (20, 0)'], ['4', '20', '5', '(20, 0) → (26, 0)']] } },
          ],
          only: [...FLY, 'tekrar', ...VARS],
          start: prog([D('ata', { v: 'x', x: 2 }), D('ata', { v: 'h', x: 2 }), D('kalkis', { h: 2 }), D('tekrar', { n: 4, b: [D('git', { x: V('x'), y: 0, h: V('h') }), D('artir', { v: 'x', x: 6 })] }), D('in')], { vars: ['x', 'h'] }),
          checks: [{ t: 'Halkalardan geçildi', f: (x) => new Set(x.rings).size >= 4, v: (x) => `${new Set(x.rings).size} / 4` }, { t: 'Değişken kullanıldı', f: (x) => x.uses(['artir', 'ata'], /\+=|\+\+/) }, landed],
          fail: crashed,
          hints: ['Döngüde iki “git” olmalı: biri halkanın önüne (x), öbürü arkasına (x + 6).', '“h değerini 1 artır” bloğunu döngünün sonuna ekle.'],
          sol: prog([D('ata', { v: 'x', x: 2 }), D('ata', { v: 'h', x: 2 }), D('kalkis', { h: 2 }), D('tekrar', { n: 4, b: [D('git', { x: V('x'), y: 0, h: V('h') }), D('git', { x: calc(V('x'), '+', 6), y: 0, h: V('h') }), D('artir', { v: 'x', x: 6 }), D('artir', { v: 'h', x: 1 })] }), D('in')], { vars: ['x', 'h'] }),
          after: 'Halka sayısı 4’ten 40’a çıksa programda yalnız tekrar sayısı değişir.',
        },
        {
          id: 'tarama', title: 'Fotoğraf taraması', en: 'Photo survey', scene: scene(GRID.map(([X, Y], i) => mark(X, Y, i + 1)), [], { limit: 120 }),
          goal: 'İç içe döngüyle altı işaretin hepsini fotoğrafla ve eve dön.',
          text: [
            { p: 'Tarla ya da şantiye haritası çıkaran drone’lar alanı **sıra sıra** tarar. Burada iki sıra var (doğu 6 ve 14 m), her sırada üç nokta (kuzey 0, 8 ve 16 m).' },
            { p: 'Dıştaki döngü sırayı, içteki döngü sıradaki noktayı değiştirir. İçteki döngü bitince **y** yeniden 0 olmalıdır.' },
            { box: 'tip', text: 'Fotoğraf, işaretin 2 m yakınındayken çekilirse sayılır. “git” komutu noktaya varmadan bitmediği için hemen ardından çekebilirsin.' },
          ],
          only: [...FLY, 'tekrar', ...VARS, 'foto'],
          start: prog([D('ata', { v: 'x', x: 6 }), D('kalkis', { h: 5 }), D('ata', { v: 'y', x: 0 }), D('tekrar', { n: 3, b: [D('git', { x: V('x'), y: V('y'), h: 5 }), D('foto'), D('artir', { v: 'y', x: 8 })] }), D('evedon')], { vars: ['x', 'y'] }),
          each: (x) => {
            const S = (x.mem.seen ||= new Set());
            x.photos.forEach((p) => GRID.forEach(([X, Y], i) => Math.hypot(p.X - X, p.Y - Y) < 2 && S.add(i)));
          },
          checks: [{ t: 'İşaretler fotoğraflandı', f: (x) => x.mem.seen?.size >= 6, v: (x) => `${x.mem.seen?.size || 0} / 6` }, landed],
          fail: crashed,
          hints: ['Şu anki program yalnız ilk sırayı çeker. Bu döngüyü bir “2 kez tekrarla” bloğunun içine al.', 'Dış döngünün içinde sıra şöyle: y = 0 yap → 3 kez (git, çek, y’yi 8 artır) → x’i 8 artır.'],
          sol: prog([D('ata', { v: 'x', x: 6 }), D('kalkis', { h: 5 }), D('tekrar', { n: 2, b: [D('ata', { v: 'y', x: 0 }), D('tekrar', { n: 3, b: [D('git', { x: V('x'), y: V('y'), h: 5 }), D('foto'), D('artir', { v: 'y', x: 8 })] }), D('artir', { v: 'x', x: 8 })] }), D('evedon')], { vars: ['x', 'y'] }),
          after: 'Bu program her sıranın sonunda başa döner. Gerçek tarama uçuşlarında ikinci sıra tersten uçulur; yol kısalır, pil kazanılır. “Fotoğraf keşfi” görevinde bunu dene.',
        },
        {
          id: 'cember', title: 'Kulenin çevresi', en: 'Around the tower', scene: scene([], [box(2, -7.5, 2, 2, 9, 'Kule')], { limit: 150 }),
          goal: 'Kısa adımlar ve küçük dönüşlerle kulenin çevresinde tam tur at.',
          text: [
            { p: 'Çok kenarlı bir şekil çembere benzer. 12 kenarda her köşede 360 / 12 = **30°** dönersin.' },
            { formula: 'R = kenar / (2 · sin(180° / n))', where: 'R: köşelerin merkeze uzaklığı (m) · kenar: adım boyu (m) · n: kenar sayısı' },
            { p: '4 m’lik adım ve 12 kenarla R ≈ 7,7 m olur. Kule pistin güneyinde, yani drone’un **sağında**.' },
          ],
          only: ['kalkis', ...TURN, 'tekrar', 'hiz', 'bekle', 'in', 'evedon'],
          start: prog([D('kalkis', { h: 4 }), D('tekrar', { n: 4, b: [D('ileri', { m: 4 }), D('don', { d: 30, y: 'sag' })] }), D('in')]),
          each: (x) => {
            const a = Math.atan2(x.Y + 7.5, x.X - 2);
            if (x.h > 1.5 && x.mem.a != null) x.mem.sum = (x.mem.sum || 0) + Math.atan2(Math.sin(a - x.mem.a), Math.cos(a - x.mem.a));
            x.mem.a = a;
          },
          checks: [{ t: 'Kulenin çevresinde 340° dolaşıldı', f: (x) => Math.abs(x.mem.sum || 0) > (340 * Math.PI) / 180, v: (x) => `${n0((Math.abs(x.mem.sum || 0) * 180) / Math.PI)}°` }, landed],
          fail: crashed,
          hints: ['Tam tur için dönüşlerin toplamı 360° olmalı: 12 × 30°.'],
          sol: prog([D('kalkis', { h: 4 }), D('tekrar', { n: 12, b: [D('ileri', { m: 4 }), D('don', { d: 30, y: 'sag' })] }), D('in')]),
          after: 'Drone burnunu gidiş yönüne çevirdiği için kuleye bakmıyor. Son bölümdeki C adımında burnu sürekli kuleye çevireceksin.',
        },
      ],
    },
    // ------------------------------------------------------------------ 4
    {
      id: 'algi', title: 'Algıla ve karar ver', en: 'Sense and decide', icon: 'eye',
      steps: [
        {
          id: 'duvar', title: 'Duvardan önce dur', en: 'Stop before the wall', scene: scene([], [box(15, 0, 1, 10, 7, 'Duvar')], { needs: ['tof'] }),
          goal: 'Duvara 1,5–3,5 m kala fotoğraf çek ve eve dön.',
          text: [
            { p: 'Öndeki **ToF** sensörü kızılötesi ışık gönderir ve yankının dönüş süresinden uzaklığı bulur. Bu sensörün menzili 4 m: daha uzakta bir şey görmez ve **4** döndürür.' },
            { p: 'Duvarın yerini bilmiyormuş gibi davran. Öndeki uzaklık 3 m’den büyük **olduğu sürece** yarım metre ilerle.' },
            { box: 'note', title: 'Neden küçük adım?', text: '“ilerle” komutu bitene kadar program sensöre bakmaz. Bir seferde 5 m ilerlersen duvarı fark edecek zamanın kalmaz.' },
          ],
          only: ['kalkis', ...TURN, 'hiz', 'bekle', 'evedon', 'in', ...LOOP, 'onmesafe', 'foto'],
          start: prog([D('kalkis', { h: 3 }), D('ileri', { m: 8 }), D('foto'), D('evedon')]),
          each: (x) => {
            const p = x.photos[x.photos.length - 1];
            if (p) x.mem.gap = 14.5 - p.X;
          },
          checks: [{ t: 'Fotoğraf duvara 1,5–3,5 m kala', f: (x) => x.mem.gap >= 1.5 && x.mem.gap <= 3.5, v: (x) => (x.mem.gap == null ? '' : `${n1(x.mem.gap)} m`) }, { t: 'Ön sensör kullanıldı', f: (x) => x.uses('onmesafe', /onMesafe|frontDistance/) }, landed],
          fail: crashed,
          hints: ['“… olduğu sürece tekrarla” bloğunun koşuluna karşılaştırma koy: öndeki engele uzaklık > 3.', 'Döngünün içi: burun yönünde 0,5 m ilerle.'],
          sol: prog([D('kalkis', { h: 3 }), D('surece', { k: cmp(D('onmesafe'), '>', 3), b: [D('ileri', { m: 0.5 })] }), D('foto'), D('evedon')]),
          after: 'Duvarı 5 m öteye taşısan program yine doğru yerde durur. Sabit “8 m ilerle” yazan program ise ya erken durur ya da çarpar.',
        },
        {
          id: 'olc', title: 'Binanın yüksekliğini ölç', en: 'Measure the building', scene: scene([mark(12, 0, 'B', 1)], [box(12, 0, 6, 6, 5, 'Bina')], { needs: ['lidar'] }),
          goal: 'Binanın üstünde yüksekliğini hesapla ve seri ekrana yaz.',
          text: [
            { p: 'Barometre drone’un **kalkış noktasına** göre yüksekliğini verir. Alttaki lidar ise **altındaki yüzeye** uzaklığı ölçer.' },
            { formula: 'bina = yükseklik − alttaki uzaklık', where: 'yükseklik: barometre (m) · alttaki uzaklık: lidar (m)' },
            { p: 'Bina doğuda 12 m’de. 9 m yükseklikten git ve tam üstündeyken ölç.' },
          ],
          only: [...FLY, ...VARS, 'irtifa', 'altmesafe', 'yaz'],
          start: prog([D('kalkis', { h: 9 }), D('git', { x: 12, y: 0, h: 9 }), D('yaz', { m: 'bina', x: D('irtifa') }), D('evedon')]),
          checks: [
            { t: 'Yazılan son sayı 4,6–5,4 m', f: (x) => Math.abs((x.num() ?? 99) - 5) <= 0.4, v: (x) => (x.num() == null ? '' : `${n1(x.num())} m`) },
            { t: 'Lidar kullanıldı', f: (x) => x.uses('altmesafe', /mesafe\(|distance\(/) }, landed],
          fail: crashed,
          hints: ['Yazdırma bloğunun içine çıkarma işlemi koy.', 'İşlemin solu “yükseklik”, sağı “alttaki yüzeye uzaklık”.'],
          sol: prog([D('kalkis', { h: 9 }), D('git', { x: 12, y: 0, h: 9 }), D('yaz', { m: 'bina', x: calc(D('irtifa'), '-', D('altmesafe')) }), D('evedon')]),
          after: 'Tarım drone’ları aynı farkı ters yönde kullanır: arazinin yüksekliği değişse bile bitkilerin 3 m üstünde kalırlar.',
        },
        {
          id: 'pil', title: 'Pil bitmeden dön', en: 'Return before it runs out', scene: scene([mark(12, 6, 1), mark(12, -6, 2)], [], { limit: 240, capacity: (A) => Math.min(1, 84 / (0.9 * Math.max(0.5, A.tHover) * 60)) }),
          goal: 'Pil %50’nin üstünde olduğu sürece iki işaret arasında tur at, sonra eve dön.',
          text: [
            { p: 'LiPo pil tam boşalana kadar kullanılmaz. Hücre gerilimi 3,3 V’un altına inerse pil kalıcı zarar görür. Ayrıca **eve dönüş** için de enerji gerekir.' },
            { p: 'Bu drone’da yıpranmış küçük bir pil var. Tur sayısını önceden yazmak yerine pile sor: pil %50’den büyük **olduğu sürece** tur at.' },
            { box: 'warn', title: 'Pay bırak', text: 'Karar yalnız tur başında verilir. Son tur başladığında pil %51 olabilir ve tur bitince çok daha düşük olur. Eşiği seçerken bir turun harcadığını da düşün.' },
          ],
          only: [...FLY, ...LOOP, 'tekrar', 'pil', 'yaz'],
          start: prog([D('hiz', { v: 5 }), D('kalkis', { h: 4 }), D('tekrar', { n: 2, b: [D('git', { x: 12, y: 6, h: 4 }), D('git', { x: 12, y: -6, h: 4 })] }), D('evedon')]),
          each: (x) => {
            const M = x.mem;
            const at = x.d(12, 6) < 2 ? 1 : x.d(12, -6) < 2 ? 2 : 0;
            if (at && at !== M.at) {
              M.at = at;
              if (at === 2) M.laps = (M.laps || 0) + 1;
            }
          },
          checks: [
            { t: 'En az 3 tur atıldı', f: (x) => (x.mem.laps || 0) >= 3, v: (x) => `${x.mem.laps || 0}` },
            { t: 'Pil ölçülerek karar verildi', f: (x) => x.uses('pil', /\bpil\(|battery\(/) },
            { t: 'Pil %50’nin altına inmişken evde, %20’den çok kaldı', live: true, f: (x) => x.landed && x.soc < 50 && x.soc > 20, v: (x) => `%${n0(x.soc)}` },
            { t: 'Piste indi', live: true, f: (x) => x.landed && x.d(0, 0) < 1.5 },
          ],
          fail: crashed,
          hints: ['“2 kez tekrarla” yerine “… olduğu sürece tekrarla” kullan.', 'Koşul: pil (%) > 50.'],
          sol: prog([D('hiz', { v: 5 }), D('kalkis', { h: 4 }), D('surece', { k: cmp(D('pil'), '>', 50), b: [D('git', { x: 12, y: 6, h: 4 }), D('git', { x: 12, y: -6, h: 4 })] }), D('evedon')]),
          after: 'Gerçek uçuş kartlarında bu davranış hazır gelir: pil eşiğin altına inince drone kendi kendine eve döner. Rüzgâra karşı dönüş daha çok enerji ister, bu yüzden rüzgârlı günde eşik yükseltilir.',
        },
        {
          id: 'isi', title: 'Isı izini ara', en: 'Search for heat', scene: scene([], [], { limit: 200, search: HEAT }),
          goal: 'Alanı tara, ısı görünen yeri işaretle ve eve dön.',
          text: [
            { p: 'Arama kurtarma drone’ları termal kamerayla insan vücudunun ısısını arar. Kamera yalnız **altındaki** alanı görür. 8 m yükseklikte görüş yarıçapı yaklaşık 3,6 m’dir.' },
            { p: 'Alan doğuda 0–20 m, kuzeyde 4–20 m. Noktaların arası görüş çapından (7,2 m) küçük olursa boşluk kalmaz. Kişinin yeri her denemede değişir.' },
            { p: 'Her noktada sor: **altta ısı kaynağı varsa** bu noktayı işaretle.' },
          ],
          only: [...FLY, 'tekrar', ...LOOP, ...VARS, 'isi', 'isaretle', 'foto'],
          start: prog([D('hiz', { v: 6 }), D('ata', { v: 'y', x: 7 }), D('kalkis', { h: 8 }), D('tekrar', { n: 3, b: [D('ata', { v: 'x', x: 2 }), D('tekrar', { n: 5, b: [D('git', { x: V('x'), y: V('y'), h: 8 }), D('artir', { v: 'x', x: 4 })] }), D('artir', { v: 'y', x: 5 })] }), D('evedon')], { vars: ['x', 'y'] }),
          checks: [
            { t: 'İşaret kişiye 4 m’den yakın', f: (x) => x.victim && x.marks.some((m) => Math.hypot(m.X - x.victim.X, m.Y - x.victim.Y) < 4), v: (x) => (x.marks.length ? `${n1(Math.min(...x.marks.map((m) => Math.hypot(m.X - x.victim.X, m.Y - x.victim.Y))))} m` : '') },
            landed,
          ],
          fail: crashed,
          hints: ['Tarama hazır. Eksik olan karar: “git” bloğunun hemen altına bir “eğer” koy.', 'eğer (altta ısı kaynağı var) ise → bu noktayı işaretle.'],
          sol: prog([D('hiz', { v: 6 }), D('ata', { v: 'y', x: 7 }), D('kalkis', { h: 8 }), D('tekrar', { n: 3, b: [D('ata', { v: 'x', x: 2 }), D('tekrar', { n: 5, b: [D('git', { x: V('x'), y: V('y'), h: 8 }), D('eger', { k: D('isi'), b: [D('isaretle')] }), D('artir', { v: 'x', x: 4 })] }), D('artir', { v: 'y', x: 5 })] }), D('evedon')], { vars: ['x', 'y'] }),
          after: 'Yükselirsen görüş alanı büyür ve daha az noktayla tararsın ama kişi görüntüde küçülür. Gerçek aramada yükseklik, kameranın çözünürlüğüne göre seçilir.',
        },
      ],
    },
    // ------------------------------------------------------------------ 5
    {
      id: 'c', title: 'C koduna geç', en: 'Move to C code', icon: 'code',
      steps: [
        {
          id: 'c-oku', mode: 'kod', title: 'Kodu oku ve düzelt', en: 'Read and fix the code', scene: scene([target(16, 6)], [ring(1, 8, 6, 5, 0, 1.4)]),
          goal: 'Koddaki iki sayıyı düzelt: drone halkadan geçsin ve hedefe insin.',
          text: [
            { p: 'Bloklar arka planda C koduna çevriliyordu. Bloktaki her giriş, kodda parantez içindeki bir sayıdır.' },
            { table: { head: ['Blok', 'C kodu'], rows: [['3 m yükseğe kalk', '`kalkis(3);`'], ['git: doğu 5, kuzey 0, yükseklik 3', '`git(5, 0, 3);`'], ['2 saniye bekle', '`bekle(2000);`'], ['olduğun yere in', '`in();`']] } },
            { p: '`//` işaretinden sonrası açıklamadır, çalışmaz. **bekle** milisaniye ister: 1000 ms = 1 saniye.' },
            { p: 'Halkanın ortası doğu 8, kuzey 6 noktasında ve **5 m** yükseklikte. Kod şu anda başka bir yükseklikte uçuyor.' },
          ],
          code: `// Halkadan geç, hedefe in
void setup() {
  hizAyarla(3);
  kalkis(3);           // kalkış yüksekliği (m)
  git(3, 6, 3);        // halkanın önü
  git(13, 6, 3);       // halkanın arkası
  git(16, 6, 3);       // hedefin üstü
  bekle(1000);
  in();
}

void loop() {}
`,
          solCode: (c) => c.replace('git(3, 6, 3)', 'git(3, 6, 5)').replace('git(13, 6, 3)', 'git(13, 6, 5)'),
          checks: [{ t: 'Halkadan geçildi', f: (x) => x.rings.includes(1) }, { t: 'Hedefe 1,5 m’den yakın', live: true, f: (x) => x.d(16, 6) < 1.5, v: (x) => `${n1(x.d(16, 6))} m` }, landed],
          fail: crashed,
          hints: ['git(doğu, kuzey, yükseklik): üçüncü sayıya bak.', 'Halkanın önündeki ve arkasındaki noktanın ikisi de 5 m olmalı.'],
          after: 'Halkaya eğik girmemek için önce ön nokta, sonra arka nokta verildi. İkisi aynı yükseklikte olunca drone halkadan düz geçer.',
        },
        {
          id: 'c-yorunge', mode: 'kod', title: 'sin ve cos ile yörünge', en: 'Orbit with sin and cos', scene: scene([], [box(8, 0, 2, 2, 8, 'Kule')], { limit: 150 }),
          goal: 'for döngüsüyle kulenin çevresinde 6 m yarıçaplı tam tur at, burnun kuleye baksın.',
          text: [
            { p: 'Bir çemberin üstündeki noktayı **açı** ile bulursun:' },
            { formula: 'X = mx + R · cos(a)\nY = my + R · sin(a)', where: 'mx, my: merkez (m) · R: yarıçap (m) · a: açı (radyan)' },
            { p: 'C’de `sin` ve `cos` açıyı **radyan** olarak ister. `radians(90)` dereceyi radyana çevirir. `bak(X, Y)` burnu verilen noktaya döndürür.' },
            { code: 'for (int a = 0; a <= 360; a += 30) {\n  // a sırayla 0, 30, 60 … 360 olur\n}', note: 'for döngüsü: başlangıç; koşul; her turdan sonra yapılacak iş' },
          ],
          code: `// Kulenin çevresinde yörünge
const float MX = 8, MY = 0;    // kulenin yeri
const float R = 6;             // yörünge yarıçapı (m)

void setup() {
  hizAyarla(3);
  kalkis(4);
  for (int a = 180; a <= 270; a += 30) {
    float x = MX + R * cos(radians(a));
    float y = MY;                       // eksik: R * sin(...)
    git(x, y, 4);
    bak(MX, MY);
  }
  eveDon();
}

void loop() {}
`,
          solCode: (c) => c.replace('a <= 270', 'a <= 540').replace('float y = MY;                       // eksik: R * sin(...)', 'float y = MY + R * sin(radians(a));'),
          each: (x) => {
            const r = x.d(8, 0);
            const a = Math.atan2(x.Y, x.X - 8);
            const M = x.mem;
            if (x.h > 2 && r > 4 && r < 8) {
              if (M.a != null) M.sum = (M.sum || 0) + Math.atan2(Math.sin(a - M.a), Math.cos(a - M.a));
              M.a = a;
              // burun kuleye bakıyor mu? (noktalarda durunca ölçülür)
              if (x.vh < 0.5) {
                const e = Math.abs(Math.atan2(Math.sin(Math.atan2(-x.Y, 8 - x.X) - x.yaw), Math.cos(Math.atan2(-x.Y, 8 - x.X) - x.yaw)));
                if (e < 0.35) (M.look ||= new Set()).add(Math.round((a * 6) / Math.PI));
              }
            } else M.a = null;
          },
          checks: [
            { t: 'Kulenin çevresinde 340° dolaşıldı', f: (x) => Math.abs(x.mem.sum || 0) > 5.93, v: (x) => `${n0((Math.abs(x.mem.sum || 0) * 180) / Math.PI)}°` },
            { t: 'En az 8 noktada kuleye bakıldı', f: (x) => x.mem.look?.size >= 8, v: (x) => String(x.mem.look?.size || 0) },
            landed,
          ],
          fail: crashed,
          hints: ['Kod şimdi y’yi hiç değiştirmiyor ve drone kuleye doğru uçuyor. y satırına `+ R * sin(radians(a))` ekle.', 'Tam tur için açı 180’den 540’a kadar gitmeli (180 + 360).'],
          after: 'Başlangıç açısı 180, çünkü pist kulenin batısında. Bina ve köprü denetiminde kullanılan **yörünge çekimi** tam olarak budur.',
        },
        {
          id: 'c-takip', mode: 'kod', title: 'Durmadan izle', en: 'Follow without stopping', scene: { ...MISSIONS.takip, id: undefined, limit: 60, pads: [HOME] },
          goal: 'Hareket eden aracı 15 saniye boyunca 3 m’den yakın izle.',
          text: [
            { p: '`git` hedefe varana kadar bekletir. Hareket eden bir şeyi izlerken bu işe yaramaz: sen varana kadar o gitmiş olur.' },
            { p: '`yonel` yeni hedefi verir ve **hemen** sonraki satıra geçer. `loop()` içinde saniyede on kez çağırınca drone hedefi sürekli günceller.' },
            { p: '`hedefX()` ve `hedefY()` aracın üzerindeki GPS vericisinden gelen konumdur.' },
          ],
          code: `// Aracı izle
void setup() {
  hizAyarla(8);
  kalkis(5);
}

void loop() {
  git(hedefX(), hedefY(), 5);     // varana kadar bekler
  bekle(100);
}
`,
          solCode: (c) => c.replace('git(hedefX(), hedefY(), 5);     // varana kadar bekler', 'yonel(hedefX(), hedefY(), 5);'),
          each: (x, dt) => {
            const m = MISSIONS.takip.mover(x.time);
            x.gap = Math.hypot(x.X - m.X, x.Y - m.Y);
            hold('t', (y) => y.h > 2 && y.gap < 3)(x, dt);
          },
          checks: [{ t: '15 s kesintisiz izlendi', f: (x) => x.mem.t >= 15, v: (x) => `${n1(Math.min(15, x.mem.t || 0))} s · ${n1(x.gap)} m` }],
          fail: crashed,
          hints: ['loop() içindeki `git` komutunu `yonel` ile değiştir.'],
          after: 'Drone aracın biraz gerisinde kalır, çünkü hep aracın **az önceki** yerine gider. Aracın hızını hesaplayıp önüne nişan almak bu farkı kapatır. “Araç takibi” görevinde deneyebilirsin.',
        },
      ],
    },
  ],
};

/**
 * Adım koşullarının gördüğü durum (Y kuzey, h yükseklik, turn sağa artı).
 * @param o { body, fc, run?, state?, code?, uses?, time?, flown? }
 */
export function droneContext(o) {
  const { body, fc, run } = o;
  const b = body.pos;
  const eu = qEuler(body.q);
  const touch = [...body.events].reverse().find((e) => e.type === 'touch');
  const flown = run ? run.flown : !!o.flown;
  return {
    time: run ? run.t : (o.time ?? body.t),
    X: b[0], Y: -b[2], h: b[1], yaw: eu.yaw, th: -eu.yaw,
    vh: Math.hypot(body.vel[0], body.vel[2]), vz: body.vel[1],
    moving: Math.hypot(...body.vel) > 0.15,
    armed: fc.armed, mode: fc.mode, soc: body.soc * 100,
    crashed: body.crashed ? body.crashReason || 'çarpma' : null,
    landed: flown && !fc.armed && body.onGround && !body.crashed,
    touch: touch ? touch.speed : flown && !fc.armed && body.onGround ? 0.3 : null,
    rings: run?.rings || [], photos: run?.photos || [], marks: run?.marks || [], drops: run?.drops || [],
    victim: run?.victim || null, serial: run?.serial || [],
    /** Seri ekrana yazılan son sayı */
    num() {
      for (let i = (run?.serial.length || 0) - 1; i >= 0; i--) {
        const m = String(run.serial[i].text).match(/-?\d+(?:\.\d+)?(?!.*\d)/);
        if (m) return Number(m[0]);
      }
      return null;
    },
    d: (X, Y) => Math.hypot(b[0] - X, -b[2] - Y),
    state: o.state, code: o.code || '', uses: o.uses || (() => true),
  };
}
