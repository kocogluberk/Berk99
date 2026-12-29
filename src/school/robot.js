// Robot okulu: ilk motordan durum makinesine 26 adım. Her adım gerçek devre + gerçek pistte koşulur,
// koşullar canlı denetlenir. Çözümler tests/school-robot.test.js içinde simülatörde doğrulanır.
import { make, emptyProgram } from '../blockcode/blocks.js';
import './tracks.js';

const M = (t, a) => make('robot', t, a);
const V = (v) => M('deger', { v });
const cmp = (a, op, b) => M('karsilastir', { a, op, b });
const calc = (a, op, b) => M('hesap', { a, op, b });
export const prog = (loop, o = {}) => ({ ...emptyProgram('robot'), ...o, loop });
const once = (start, o = {}) => ({ ...emptyProgram('robot'), ...o, start });

const n0 = (v) => String(Math.round(v));
const n1 = (v) => v.toFixed(1).replace('.', ',');

const MOVE = ['ileri', 'geri', 'dur', 'bekle'];
const TURN = [...MOVE, 'sola', 'saga', 'motorlar'];
const LOGIC = ['eger', 'egerdegil', 'surece', 'olana', 'tekrar', 'cik', 'karsilastir', 'mantik', 'degil', 'hesap', 'mutlak', 'sinirla'];
const VARS = ['ata', 'artir', 'deger'];
const OUT = ['led', 'bip', 'yaz', 'metin'];

const follow2 = (h) => M('egerdegil', { k: M('cizgi', { y: 'sol' }), b: [M('motorlar', { l: 0, r: h })], e: [M('egerdegil', { k: M('cizgi', { y: 'sag' }), b: [M('motorlar', { l: h, r: 0 })], e: [M('ileri', { v: h })] })] });
const stopped = { t: 'Robot durdu', live: true, f: (x) => x.still > 0.4 };
const noHit = (x) => x.st.collisions > 0 && 'Robot çarptı. Programı değiştirip Baştan düğmesine bas.';

export const ROBOT_SCHOOL = {
  id: 'robot',
  title: 'Robot okulu',
  desc: 'Gerçek robotu simülatörde adım adım programla. Bloklarla başla, son bölümde C koduna geç. Hedefler sen çalıştırırken denetlenir.',
  chapters: [
    // ------------------------------------------------------------------ 1
    {
      id: 'hareket', title: 'İlk hareket', en: 'First moves', icon: 'motor',
      steps: [
        {
          id: 'ileri', title: 'Motorları çalıştır', en: 'Run the motors', bot: 'okul', track: 'o-duz', secs: 6,
          goal: 'Robot en az 40 cm ilerlesin, sonra dursun.',
          text: [
            { p: 'Robotun iki tekerleği var ve her birini ayrı bir motor döndürüyor. İki tekerlek **aynı hızda ileri** dönünce robot düz gider.' },
            { p: 'Kart motoru doğrudan süremez: pin en çok 20–40 mA verir, motor ise yüzlerce mA ister. Araya **L298N motor sürücüsü** girer. Kart yalnız yönü (IN1–IN4) ve hızı (ENA, ENB) söyler, akımı pil verir.' },
            { p: 'Hız **yüzde** ile verilir. %60, sürücünün motoru zamanın %60’ında açık tutması demektir. Buna **PWM** denir.' },
            { box: 'tip', title: 'Dene', text: 'Listeden **ileri git** bloğuna dokun. Sonra **bekle** ve **dur** ekle. **Yükle ve çalıştır** düğmesine bas.' },
          ],
          only: MOVE, start: once([]),
          checks: [{ t: 'En az 40 cm yol', f: (x) => x.st.distance >= 40, v: (x) => `${n0(x.st.distance)} cm` }, stopped],
          hints: ['Komutlar yukarıdan aşağıya sırayla çalışır. “bekle” yoksa robot ileri komutunu alır almaz “dur” komutunu da alır.', 'Sıra şöyle: ileri git %60 → 1 saniye bekle → dur.'],
          sol: once([M('ileri', { v: 60 }), M('bekle', { s: 1.2 }), M('dur')]),
          after: '“bekle” sırasında motorlar son verilen hızla dönmeye devam eder. Robotu durduran şey sürenin bitmesi değil, “dur” komutudur.',
        },
        {
          id: 'metre', title: 'Tam bir metre', en: 'Exactly one metre', bot: 'okul', track: 'o-duz', secs: 8,
          goal: 'Yeşil şeritte (92–108 cm) dur.',
          text: [
            { p: 'Hızı ve süreyi bilirsen yolu hesaplayabilirsin:' },
            { formula: 'yol = hız × süre', where: 'yol: cm · hız: cm/s · süre: s' },
            { p: 'Hızı ölçmek için robotu 1 saniye sür ve üstteki **Yol** değerini oku. %60’ta 1 saniyede yaklaşık 49 cm gidiyorsa 100 cm için kaç saniye gerekir?' },
            { box: 'note', title: 'Kalkış payı', text: 'Motor hıza bir anda çıkmaz, dururken de biraz kayar. İlk hesabın birkaç santim şaşabilir. Süreyi 0,1 saniyelik adımlarla düzelt.' },
          ],
          only: MOVE, start: once([M('ileri', { v: 60 }), M('bekle', { s: 1 }), M('dur')]),
          checks: [{ t: 'Başlangıçtan 92–108 cm uzakta', live: true, f: (x) => x.dx >= 92 && x.dx <= 108, v: (x) => `${n0(x.dx)} cm` }, stopped],
          hints: ['1 saniyede 49 cm giden robot 2 saniyede yaklaşık iki katı gider.', 'Bekleme süresini 2 saniye yap, sonra sonuca göre 0,1 s ekle ya da çıkar.'],
          sol: once([M('ileri', { v: 60 }), M('bekle', { s: 2 }), M('dur')]),
          after: 'Zamanla ölçmek kolaydır ama pil zayıflayınca motor yavaşlar ve aynı süre daha kısa yola yetmez. İkinci bölümde bunu enkoderle çözeceksin.',
        },
        {
          id: 'don', title: 'Yerinde dön', en: 'Spin in place', bot: 'okul', track: 'o-alan', secs: 6,
          goal: 'Robot sağa 90° dönsün (80–100° arası).',
          text: [
            { p: 'Bir tekerlek ileri, öteki geri dönünce robot olduğu yerde döner. Dönüşün merkezi iki tekerleğin tam ortasıdır.' },
            { p: 'Tekerleklerin arası 13 cm. 360° dönerken her tekerlek 13 cm çaplı dairenin çevresini gider: 3,14 × 13 ≈ 41 cm. 90° için bunun dörtte biri, yaklaşık **10 cm** yeter.' },
            { p: 'Bu kadar kısa yolda süre de kısadır. 0,3 saniyeyle başla.' },
          ],
          only: TURN, start: once([]),
          checks: [{ t: 'Sağa 80–100° dönüş', live: true, f: (x) => x.turn >= 80 && x.turn <= 100, v: (x) => `${n0(x.turn)}°` }, stopped],
          fail: (x) => x.turn < -30 && 'Robot sola döndü. “sağa dön” bloğunu kullan.',
          hints: ['yerinde sağa dön %50 → bekle → dur. Yalnız bekleme süresini değiştir.', '%50 hızda 0,3 ile 0,5 saniye arasını dene.'],
          sol: once([M('saga', { v: 50 }), M('bekle', { s: 0.4 }), M('dur')]),
          after: 'Dönüş çok hassastır: 0,05 saniyelik fark bile yaklaşık 14° değiştirir. Robotlar bu yüzden dönüşü enkoder ya da jiroskopla ölçer.',
        },
        {
          id: 'kare', title: 'Kare çiz', en: 'Draw a square', bot: 'okul', track: 'o-alan', secs: 16,
          goal: '“tekrarla” bloğuyla kare çiz ve başladığın yere 20 cm’den yakın dön.',
          text: [
            { p: 'Karenin dört kenarı aynıdır: **ileri git, sağa dön**. Aynı iki satırı dört kez yazmak yerine **tekrarla** bloğunun içine bir kez yaz.' },
            { p: 'Döngü kullanmanın asıl yararı değişiklikte görünür. Kenarı uzatmak istersen tek sayıyı değiştirirsin.' },
            { box: 'tip', text: 'Önceki adımda bulduğun dönüş süresini kullan. Hata her köşede birikir: köşe başına 5° şaşan robot dört köşede 20° şaşar.' },
          ],
          only: [...TURN, 'tekrar'], start: once([M('tekrar', { n: 4, b: [M('ileri', { v: 60 }), M('bekle', { s: 1 })] }), M('dur')]),
          checks: [
            { t: '“tekrarla” kullanıldı', f: (x) => x.uses('tekrar', /\b(for|while)\b/) },
            { t: 'En az 150 cm yol', f: (x) => x.st.distance >= 150, v: (x) => `${n0(x.st.distance)} cm` },
            { t: 'Toplam 330–390° dönüş', live: true, f: (x) => x.turn >= 330 && x.turn <= 390, v: (x) => `${n0(x.turn)}°` },
            { t: 'Başlangıca 20 cm’den yakın', live: true, f: (x) => x.st.distance > 100 && x.dist < 20, v: (x) => `${n0(x.dist)} cm` },
            stopped,
          ],
          fail: noHit,
          hints: ['Döngünün içinde dört blok olmalı: ileri, bekle, sağa dön, bekle.', 'Köşede kaymayı azaltmak için dönüşten önce ve sonra kısa bir “dur” + “bekle 0,2” koy.'],
          sol: once([M('tekrar', { n: 4, b: [M('ileri', { v: 60 }), M('bekle', { s: 1 }), M('dur'), M('bekle', { s: 0.3 }), M('saga', { v: 50 }), M('bekle', { s: 0.4 }), M('dur'), M('bekle', { s: 0.3 })] })]),
          after: 'Köşelerde durmak hatayı azaltır, çünkü robot dönüşe her seferinde aynı hızla başlar.',
        },
        {
          id: 'daire', title: 'Daire çiz', en: 'Drive a circle', bot: 'okul', track: 'o-alan', secs: 16,
          goal: 'Durmadan tam bir daire çiz: en az 360° dön ve 120 cm’den çok yol git.',
          text: [
            { p: 'İki tekerlek aynı yönde ama **farklı hızda** dönerse robot yay çizer. Yavaş tekerlek içte kalır.' },
            { formula: 'R = (13 / 2) · (sol + sağ) / (sol − sağ)', where: 'R: dairenin yarıçapı (cm) · sol: sol tekerleğin hızı · sağ: sağ tekerleğin hızı' },
            { p: 'Hızlar birbirine yaklaştıkça daire büyür, eşit olunca robot düz gider.' },
            { box: 'note', title: 'Yüzde, hız değildir', text: 'Formüldeki hızlar tekerleğin **gerçek** hızıdır. Sen motora yüzde verirsin. %35 alan içteki tekerleği dıştaki sürükler ve o da beklenenden hızlı döner. Bu yüzden robotun çizdiği daire, yüzdeleri formüle koyunca bulduğundan büyük çıkar. Doğru yarıçapı deneyerek bul.' },
          ],
          only: TURN, start: once([M('motorlar', { l: 60, r: 60 }), M('bekle', { s: 2 }), M('dur')]),
          checks: [
            { t: 'En az 360° dönüş', f: (x) => Math.abs(x.turn) >= 360, v: (x) => `${n0(Math.abs(x.turn))}°` },
            { t: 'En az 120 cm yol', f: (x) => x.st.distance >= 120, v: (x) => `${n0(x.st.distance)} cm` },
          ],
          fail: noHit,
          hints: ['“motorlar: sol, sağ” bloğunda iki sayıyı farklı yap.', 'Sol %70, sağ %35 ve 10 saniye bekleme yeterli.'],
          sol: once([M('motorlar', { l: 70, r: 35 }), M('bekle', { s: 10 }), M('dur')]),
          after: 'Çizgi izleyen robotlar da böyle döner: durup dönmek yerine iki tekerleğin hızını birbirinden ayırır.',
        },
      ],
    },
    // ------------------------------------------------------------------ 2
    {
      id: 'olc', title: 'Ölçerek hareket', en: 'Measured motion', icon: 'ruler',
      steps: [
        {
          id: 'enkoder', title: 'Tekerlek yolunu say', en: 'Count wheel travel', bot: 'okul', track: 'o-duz', secs: 12, volts: 6.2,
          goal: 'Pil zayıf olduğu hâlde 92–108 cm’de dur. Süre kullanma, tekerleğin yolunu ölç.',
          text: [
            { p: 'Bu adımda pil **6,2 V**’a düştü. Az önceki 2 saniyelik program artık bir metreye yetmez. Dene ve gör.' },
            { p: 'Tekerleğin yanındaki **enkoder** delikli bir diske bakar. Disk döndükçe sensör açılıp kapanır ve kart bu değişimleri sayar. Diskte 20 delik, yani turda 40 değişim var.' },
            { formula: 'değişim başına yol = π · 6,6 / 40 = 0,518 cm', where: '6,6: tekerleğin çapı (cm) · 40: bir turdaki değişim sayısı' },
            { p: '**olana kadar bekle** bloğuna şu koşulu koy: *sol tekerleğin yolu ≥ 98*. Robot artık süreye değil yola bakar.' },
          ],
          only: [...MOVE, 'olana', 'surece', 'karsilastir', 'yol', 'yolsifirla'], start: once([M('ileri', { v: 60 }), M('bekle', { s: 2 }), M('dur')]),
          checks: [
            { t: 'Tekerlek yolu ölçüldü', f: (x) => x.uses(['yol', 'ilericm'], /Tik|Yol\s*\(/) },
            { t: 'Başlangıçtan 92–108 cm uzakta', live: true, f: (x) => x.dx >= 92 && x.dx <= 108, v: (x) => `${n0(x.dx)} cm` }, stopped],
          hints: ['“2 saniye bekle” bloğunu sil, yerine “… olana kadar bekle” koy.', 'Koşul: sol tekerleğin yolu (cm) ≥ 98. Robot durana kadar 1–2 cm daha kayar.'],
          sol: once([M('yolsifirla'), M('ileri', { v: 60 }), M('olana', { k: cmp(M('yol', { y: 'sol' }), '>=', 98) }), M('dur')]),
          after: 'Enkoder pil zayıflasa da doğru sayar. Yanıldığı tek yer tekerleğin kaymasıdır: disk döner ama robot ilerlemez.',
        },
        {
          id: 'cokgen', title: 'Altıgen', en: 'Hexagon', bot: 'okul', track: 'o-alan', secs: 26,
          goal: 'Kenarı 30 cm olan bir altıgen çiz ve başladığın yere 12 cm’den yakın dön.',
          text: [
            { p: '**cm ileri git** ve **derece dön** blokları enkoderi kendisi sayar. Üretilen C kodunda `ileriCm()` ve `donDerece()` fonksiyonlarına bakabilirsin.' },
            { p: 'Kapalı bir şeklin çevresini dolaşan robot toplam 360° döner. O hâlde köşe sayısını bilmek dönüş açısını verir:' },
            { formula: 'köşede dönüş = 360° / köşe sayısı' },
            { p: 'Üçgende 120°, karede 90°, altıgende 60°.' },
          ],
          only: ['tekrar', 'ilericm', 'donderece', 'bekle', 'dur'], start: once([M('tekrar', { n: 4, b: [M('ilericm', { d: 30 }), M('donderece', { d: 90 })] })]),
          checks: [
            { t: 'En az 160 cm yol', f: (x) => x.st.distance >= 160, v: (x) => `${n0(x.st.distance)} cm` },
            { t: 'Altı köşe dönüldü', f: (x) => x.turns >= 6, v: (x) => `${x.turns} köşe` },
            { t: 'Başlangıca 12 cm’den yakın', live: true, f: (x) => x.st.distance > 100 && x.dist < 12, v: (x) => `${n0(x.dist)} cm` }, stopped],
          each: countTurns,
          fail: noHit,
          hints: ['Tekrar sayısını ve dönüş açısını değiştir.', '6 kez tekrarla: 30 cm ileri, 60° sağa dön.'],
          sol: once([M('tekrar', { n: 6, b: [M('ilericm', { d: 30 }), M('donderece', { d: 60 })] })]),
          after: 'Aynı kural yıldızda da geçerlidir, yalnız robot iki tam tur döner: beş köşeli yıldızın dönüş açısı 720 / 5 = 144°.',
        },
        {
          id: 'blok', title: 'Kendi bloğunu yap', en: 'Make your own block', bot: 'okul', track: 'o-merdiven', secs: 30,
          goal: 'Merdivenin 1, 2 ve 3 numaralı köşelerinden geç. “basamak” adında bir blok yap ve onu tekrarla.',
          text: [
            { p: 'Merdiven aynı hareketin tekrarıdır: 60 cm ileri, sağa dön, 50 cm ileri, sola dön. Bu dört işe bir ad verip kendi bloğunu yapabilirsin.' },
            { steps: ['Listede **Bloklarım** bölümünü aç, **Kendi bloğunu yap**’a dokun ve adını “basamak” yaz.', 'Çalışma alanında açılan **basamak** kutusuna dört hareketi koy.', 'Başlangıç kutusunda **3 kez tekrarla** içine **basamak** bloğunu yerleştir.'] },
            { box: 'note', text: 'C’de buna **fonksiyon** denir. İyi bir fonksiyon tek iş yapar ve adı ne yaptığını söyler.' },
          ],
          only: ['tekrar', 'ilericm', 'donderece', 'bekle', 'dur', 'cagir'], start: once([M('ilericm', { d: 60 }), M('donderece', { d: 90, y: 'sag' }), M('ilericm', { d: 50 }), M('donderece', { d: 90, y: 'sol' })]),
          checks: [
            { t: 'Kendi bloğun kullanıldı', f: (x) => x.uses('cagir', /void\s+(?!setup|loop)\w+\s*\(/) },
            { t: '1, 2 ve 3 noktalarından geçildi', f: (x) => x.st.checkpoints >= 3, v: (x) => `${x.st.checkpoints} / 3` }],
          fail: noHit,
          hints: ['Hazır gelen dört bloğu tek tek basamak kutusuna sürükle.', 'Başlangıç: 3 kez tekrarla → basamak.'],
          sol: once([M('tekrar', { n: 3, b: [M('cagir', { f: 'basamak' })] })], { fns: [{ name: 'basamak', body: [M('ilericm', { d: 60 }), M('donderece', { d: 90, y: 'sag' }), M('ilericm', { d: 50 }), M('donderece', { d: 90, y: 'sol' })] }] }),
          after: 'Yolun şekli değişirse yalnız “basamak” değişir, programın geri kalanı aynı kalır.',
        },
      ],
    },
    // ------------------------------------------------------------------ 3
    {
      id: 'algila', title: 'Algıla ve karar ver', en: 'Sense and decide', icon: 'eye',
      steps: [
        {
          id: 'sonar', title: 'Mesafeyi oku', en: 'Read the distance', bot: 'okul', track: 'o-duvar', secs: 10,
          goal: 'Sonarın ölçtüğü mesafeyi seri ekrana en az 10 kez yaz ve duvara 40 cm’den çok yaklaş.',
          text: [
            { p: 'Öndeki **HC-SR04** kulağımızın duymadığı 40 kHz’lik bir ses gönderir ve yankısını bekler. Ses havada saniyede yaklaşık 343 m gider. Gidiş ve dönüş olduğu için süreyi ikiye böleriz:' },
            { formula: 'mesafe = süre × 0,0343 / 2', where: 'mesafe: cm · süre: µs' },
            { p: 'Bir sensörü kullanmadan önce **ne okuduğunu gör**. Döngüye **seri ekrana yaz** koy, yanındaki sayı yuvasına dokunup **ön mesafe** seç. Değerler bu pencerenin altındaki seri ekranda akar.' },
          ],
          only: [...MOVE, 'mesafe', 'yaz'], start: prog([], { start: [M('ileri', { v: 40 })] }),
          checks: [
            { t: 'Seri ekrana en az 10 ölçüm', f: (x) => x.serial.filter((l) => /\d/.test(l)).length >= 10, v: (x) => `${x.serial.filter((l) => /\d/.test(l)).length}` },
            { t: 'Duvara 40 cm’den yakın', f: (x) => x.front < 40, v: (x) => `${n0(x.front)} cm` }],
          hints: ['“Sürekli tekrarla” kutusuna iki blok koy: seri ekrana yaz ve 0,1 saniye bekle.', 'Yaz bloğundaki sayının yanındaki oka dokun, Sensör başlığından “ön mesafe (cm)” seç.'],
          sol: prog([M('yaz', { m: 'Mesafe:', x: M('mesafe', { y: 'on' }) }), M('bekle', { s: 0.1 })], { start: [M('ileri', { v: 40 })] }),
          after: 'Robot duvara çarptı, çünkü program ölçtüğü değerle henüz hiçbir şey yapmıyor. Sıradaki adımda karar verecek.',
        },
        {
          id: 'dur', title: 'Duvardan önce dur', en: 'Stop before the wall', bot: 'okul', track: 'o-duvar', secs: 12,
          goal: 'Duvara 15–25 cm kala dur, çarpma.',
          text: [
            { p: '**eğer** bloğu bir koşula bakar. Koşul doğruysa içindekiler çalışır, değilse atlanır.' },
            { p: 'Koşul yuvasına **karşılaştırma** koy: *ön mesafe < 25*. Doğruysa **dur**, **değilse** ileri git.' },
            { p: 'Program bu soruyu saniyede onlarca kez sorar. Robotik kodun temel kalıbı budur: **algıla → karar ver → hareket et → başa dön**.' },
            { box: 'note', title: 'Neden tam 20 yazmıyoruz?', text: 'Robot durma komutundan sonra birkaç santim kayar. Hızlıysa daha çok kayar. Eşik değeri bu payı içermelidir.' },
          ],
          only: [...MOVE, 'eger', 'egerdegil', 'karsilastir', 'mesafe', 'yaz'], start: prog([M('ileri', { v: 60 })]),
          checks: [{ t: 'Duvara 15–25 cm', live: true, f: (x) => x.front >= 15 && x.front <= 25, v: (x) => `${n0(x.front)} cm` }, stopped],
          fail: noHit,
          hints: ['“eğer … değilse” bloğunu kullan: doğruysa dur, değilse ileri git.', 'Çok yaklaşıyorsa eşiği büyüt ya da hızı düşür.'],
          sol: prog([M('egerdegil', { k: cmp(M('mesafe', { y: 'on' }), '<', 24), b: [M('dur')], e: [M('ileri', { v: 50 })] })]),
          after: 'Park sensörü de aynı mantıkla çalışır. Aradaki tek fark, arabanın durmak yerine sesli uyarı vermesidir.',
        },
        {
          id: 'say', title: 'Çizgileri say', en: 'Count the lines', bot: 'okul', track: 'o-serit', secs: 12,
          goal: 'Yerdeki çizgileri say ve üçüncüsünün üstünde ya da hemen sonrasında dur.',
          text: [
            { p: 'Alttaki **TCRT5000** yere kızılötesi ışık gönderir. Beyaz yansıtır, siyah yutar. Sensör “siyah görüyor” dediğinde robot bir çizginin üstündedir.' },
            { p: 'Kaç çizgi geçtiğini hatırlamak için bir **değişken** gerekir. Değişken, içindeki sayıyı değiştirebildiğin adlı bir kutudur.' },
            { box: 'mistake', text: 'Robot tek bir çizginin üstünden geçerken döngü onlarca kez döner. Her dönüşte sayarsan 1 çizgi 20 sayılır. Çizgiyi sayınca **çizgi bitene kadar bekle**.' },
          ],
          only: [...MOVE, 'eger', 'egerdegil', 'olana', 'karsilastir', 'degil', 'cizgi', ...VARS, 'yaz', 'bip'], start: prog([], { vars: ['sayı'], start: [M('ata', { v: 'sayı', x: 0 }), M('ileri', { v: 45 })] }),
          checks: [{ t: 'Üçüncü çizgide (en çok 20 cm sonra) duruldu', live: true, f: (x) => x.dx >= 138 && x.dx <= 172, v: (x) => `${n0(x.dx)} cm` }, stopped],
          fail: (x) => x.dx > 185 && 'Robot üçüncü çizgiyi geçti.',
          hints: ['Döngüde: eğer sol çizgi sensörü siyah görüyor ise → sayı değerini 1 artır → “siyah görmüyor” olana kadar bekle.', 'Sonra ikinci bir eğer: sayı ≥ 3 ise dur. Durduktan sonra tekrar ileri gitmemesi için ileri komutunu yalnız başlangıçta ver.'],
          sol: prog([
            M('eger', { k: M('cizgi', { y: 'sol' }), b: [M('artir', { v: 'sayı', x: 1 }), M('eger', { k: cmp(V('sayı'), '>=', 3), b: [M('dur')] }), M('olana', { k: M('degil', { a: M('cizgi', { y: 'sol' }) }) })] }),
          ], { vars: ['sayı'], start: [M('ata', { v: 'sayı', x: 0 }), M('ileri', { v: 45 })] }),
          after: '“Siyaha girdi” anını yakalamaya **kenar algılama** denir. Düğme saymak, tekerlek deliği saymak ve bariyerden geçen kişiyi saymak aynı iştir.',
        },
        {
          id: 'kacin', title: 'Engelden kaç', en: 'Avoid obstacles', bot: 'okul', track: 'o-engel', secs: 40,
          goal: '30 saniye boyunca çarpmadan dolaş ve en az 3 m yol git.',
          text: [
            { p: 'Şimdi durmak yetmez, robot yoluna devam etmeli. Yakında engel varsa: **geri çekil, dön**, sonra yeniden ilerle.' },
            { p: 'Sonar yalnız önünü görür ve yaklaşık 15°’lik dar bir koniye bakar. Eğik duran yüzeyler yankıyı başka yöne gönderir. Bu yüzden hız düşük, eşik büyük olsun.' },
          ],
          only: [...TURN, ...LOGIC, 'mesafe', 'rastgele', 'donderece', 'ilericm', 'yaz', 'bip'], start: prog([M('egerdegil', { k: cmp(M('mesafe', { y: 'on' }), '<', 20), b: [M('dur')], e: [M('ileri', { v: 60 })] })]),
          checks: [{ t: '30 saniye geçti', f: (x) => x.time >= 30, v: (x) => `${n0(x.time)} s` }, { t: 'En az 3 m yol', f: (x) => x.st.distance >= 300, v: (x) => `${n1(x.st.distance / 100)} m` }],
          fail: noHit,
          hints: ['“dur” yerine: geri %45, 0,3 s bekle, sağa dön %50, 0,4 s bekle.', 'Hâlâ çarpıyorsa eşiği 30 cm yap, hızı %50’ye düşür.'],
          sol: prog([M('egerdegil', { k: cmp(M('mesafe', { y: 'on' }), '<', 32), b: [M('geri', { v: 45 }), M('bekle', { s: 0.3 }), M('saga', { v: 50 }), M('bekle', { s: 0.42 })], e: [M('ileri', { v: 45 })] }), M('bekle', { s: 0.03 })]),
          after: 'Robot süpürgelerin ilk modelleri buna çok benzer bir programla geziyordu.',
        },
        {
          id: 'takip', title: 'Öndekini izle', en: 'Follow the leader', bot: 'okul', track: 'o-takip', secs: 26,
          goal: '20 saniye boyunca öndeki robotu çarpmadan izle; aralık 15 cm’nin altına inmesin, 60 cm’yi geçmesin.',
          text: [
            { p: '“Yakınsa dur, uzaksa git” dersen robot sarsılarak ilerler. Daha iyisi, **hızı hataya göre ayarlamak**tır:' },
            { formula: 'hız = K · (mesafe − 30)', where: 'mesafe: ölçülen aralık (cm) · 30: istenen aralık (cm) · K: kazanç' },
            { p: 'Aralık 30 cm iken hız 0’dır. Öndeki uzaklaştıkça hız artar, yaklaşırsa sayı eksiye düşer ve robot geri çekilir. Buna **oransal (P) denetim** denir.' },
            { box: 'tip', text: '**ileri git** bloğundaki sayının yanındaki oka dokun, **İşlem**’den çarpma seç, içine çıkarma koy: (ön mesafe − 30) × 4.' },
          ],
          only: ['ileri', 'motorlar', 'dur', 'bekle', ...LOGIC, 'mesafe', 'yaz', ...VARS], start: prog([M('egerdegil', { k: cmp(M('mesafe', { y: 'on' }), '<', 30), b: [M('dur')], e: [M('ileri', { v: 60 })] })]),
          checks: [
            { t: '20 saniye izledi', f: (x) => x.time >= 20, v: (x) => `${n0(x.time)} s` },
            { t: 'Hız mesafeye göre hesaplandı', f: (x) => x.uses('hesap', /mesafe[^;]*[-*]/) }],
          fail: (x) => (x.st.collisions > 0 ? 'Öndeki robota çarptın. Kazancı büyüt ya da aralığı artır.' : x.time > 4 && x.gap > 60 ? 'Öndeki robotu kaçırdın: aralık 60 cm’yi geçti. Kazancı büyüt.' : x.time > 4 && x.gap < 15 ? 'Çok yaklaştın: aralık 15 cm’nin altına indi.' : null),
          hints: ['Döngüde tek blok yeter: ileri git, hız %((ön mesafe − 30) × 4).', 'Robot titriyorsa kazancı küçült, geç kalıyorsa büyüt.'],
          sol: prog([M('ileri', { v: M('hesap', { a: M('hesap', { a: M('mesafe', { y: 'on' }), op: '-', b: 30 }), op: '*', b: 4 }) }), M('bekle', { s: 0.02 })]),
          after: 'Otomobillerdeki uyarlamalı hız sabitleyici aynı fikirle çalışır, üstüne öndeki aracın hızını da hesaba katar.',
        },
      ],
    },
    // ------------------------------------------------------------------ 4
    {
      id: 'cizgi', title: 'Çizgi izleme', en: 'Line following', icon: 'sine',
      steps: [
        {
          id: 'kenar', title: 'Tek sensörle kenar izle', en: 'Follow an edge with one sensor', bot: 'okul', track: 'scurve', secs: 40,
          goal: 'Yalnız sol sensörü kullanarak S virajın sonuna ulaş.',
          text: [
            { p: 'Tek sensör çizginin **ortasını** bilemez ama **kenarını** izleyebilir. Siyah görünce sağa, beyaz görünce sola kıvrıl: robot kenarın üstünde zikzak yaparak ilerler.' },
            { p: 'Hangi yana kıvrılacağın, çizginin hangi kenarını izlediğine bağlıdır. Sol sensör çizginin sol kenarında kalsın istiyoruz: siyaha girdiyse çizgi sağındadır, **sola** açıl; beyazsa çizgiye yaklaşmak için **sağa** kıvrıl.' },
            { box: 'note', text: 'Bu yönteme **aç-kapa denetim** denir. Ütü ve buzdolabı termostatı da böyle çalışır.' },
          ],
          only: ['motorlar', 'ileri', 'dur', 'bekle', 'eger', 'egerdegil', 'cizgi', 'degil'], start: prog([M('egerdegil', { k: M('cizgi', { y: 'sol' }), b: [], e: [] })]),
          checks: [{ t: 'Çizginin sonuna ulaşıldı', f: (x) => x.st.goal, v: (x) => `${n0(x.st.distance)} cm` }],
          fail: noHit,
          hints: ['Siyahta: motorlar sol %15, sağ %55. Beyazda: motorlar sol %55, sağ %15.', 'Virajda çizgiyi kaybediyorsa iki tekerlek arasındaki farkı büyüt.'],
          sol: prog([M('egerdegil', { k: M('cizgi', { y: 'sol' }), b: [M('motorlar', { l: 0, r: 60 })], e: [M('motorlar', { l: 60, r: 0 })] })]),
          after: 'Kenar izleme basittir ama yavaştır: robot hiç düz gitmez.',
        },
        {
          id: 'iki', title: 'İki sensörle bir tur', en: 'A lap with two sensors', bot: 'okul', track: 'oval', secs: 40,
          goal: 'Oval pistte bir tur at.',
          text: [
            { p: 'İki sensör çizginin iki yanında durur. Dört durum olabilir:' },
            { table: { head: ['Sol', 'Sağ', 'Anlamı', 'Ne yap'], rows: [['beyaz', 'beyaz', 'çizgi ortada', 'düz git'], ['siyah', 'beyaz', 'robot sağa kaçtı', 'sola dön'], ['beyaz', 'siyah', 'robot sola kaçtı', 'sağa dön'], ['siyah', 'siyah', 'kavşak', 'düz git']] } },
            { p: 'Tabloyu koda çevirmek için iç içe iki **eğer … değilse** yeter.' },
          ],
          only: ['motorlar', 'ileri', 'dur', 'bekle', ...LOGIC, 'cizgi'], start: prog([M('egerdegil', { k: M('cizgi', { y: 'sol' }), b: [M('motorlar', { l: 0, r: 60 })], e: [M('ileri', { v: 60 })] })]),
          checks: [{ t: 'Bir tur tamamlandı', f: (x) => x.st.laps >= 1, v: (x) => `${x.st.laps} tur` }],
          fail: noHit,
          hints: ['Dıştaki eğer sol sensöre baksın. “değilse” içine ikinci bir eğer koy, o da sağ sensöre baksın.', 'Sağ siyahsa: motorlar sol %60, sağ %0. Hiçbiri siyah değilse ileri %60.'],
          sol: prog([M('egerdegil', { k: M('cizgi', { y: 'sol' }), b: [M('motorlar', { l: 0, r: 60 })], e: [M('egerdegil', { k: M('cizgi', { y: 'sag' }), b: [M('motorlar', { l: 60, r: 0 })], e: [M('ileri', { v: 60 })] })] })]),
          after: 'Robot artık yalnız gerektiğinde dönüyor. Yine de her düzeltme aynı sertlikte, bu yüzden virajlarda sallanıyor.',
        },
        {
          id: 'oran', title: 'Beş sensörle oransal izleme', en: 'Proportional line following', bot: 'dizi', track: 'scurve', secs: 14,
          goal: 'S virajı 10 saniyeden kısa sürede bitir.',
          text: [
            { p: 'Beşli dizi çizginin **ne kadar** kaydığını söyler. Beş okumanın ağırlıklı ortalaması çizginin konumunu verir: −2000 en sol, 0 orta, 2000 en sağ.' },
            { formula: 'düzeltme = konum / 40', where: 'konum: çizginin yeri (−2000 … 2000) · 40: bölen; küçüldükçe tepki sertleşir' },
            { p: 'Sol motora düzeltmeyi **ekle**, sağ motordan **çıkar**. Az kaydıysa hafif, çok kaydıysa sert döner.' },
          ],
          only: ['motorlar', 'dur', 'bekle', 'hesap', 'sinirla', 'konum', ...VARS, 'yaz'], start: prog([M('ata', { v: 'düzelt', x: calc(M('konum'), '/', 600) }), M('motorlar', { l: calc(60, '+', V('düzelt')), r: calc(60, '-', V('düzelt')) })], { vars: ['düzelt'] }),
          checks: [{ t: 'Çizginin sonuna ulaşıldı', f: (x) => x.st.goal, v: (x) => `${n1(x.st.goalTime ?? x.time)} s` }, { t: '10 saniyeden kısa', f: (x) => x.st.goal && x.st.goalTime < 10 }],
          fail: (x) => (x.st.collisions ? 'Çizgiden çıktı. Böleni küçült: tepki sertleşir.' : x.st.goal && x.st.goalTime >= 10 ? 'Sona vardın ama 10 saniyeyi geçtin. Temel hızı artır.' : null),
          hints: ['Böleni 600’den 40’a indir.', 'Hâlâ yavaşsa 60 yerine 70 yaz.'],
          sol: prog([M('ata', { v: 'düzelt', x: calc(M('konum'), '/', 40) }), M('motorlar', { l: calc(60, '+', V('düzelt')), r: calc(60, '-', V('düzelt')) })], { vars: ['düzelt'] }),
          after: 'Bölen 40 demek Kp = 1/40 demektir. Kp büyüdükçe robot çizgiye daha çabuk döner ama bir yerden sonra sallanmaya başlar.',
        },
        {
          id: 'pd', title: 'Salınımı söndür (PD)', en: 'Damp the wobble (PD)', bot: 'dizi', track: 'oval', secs: 20,
          goal: 'Oval turu 9,8 saniyeden kısa sürede, çizgiden çıkmadan tamamla. Düzeltmede konumun **değişimini** de kullan.',
          text: [
            { p: 'Yalnız oransal düzeltmeyle bu pistte tur 10 saniyenin altına zor iner. Hız artınca oransal düzeltme geç kalır: robot çizgiyi geçer, geri döner, yine geçer. Çözüm, hatanın **ne yöne gittiğine** de bakmaktır.' },
            { formula: 'düzeltme = konum / 25 + (konum − önceki) / 3' },
            { p: 'Çizgiye hızla yaklaşırken ikinci terim ters işaretlidir ve direksiyonu erkenden toplar. Buna **türev (D) terimi** denir.' },
            { steps: ['konum değişkenine çizginin konumunu ata.', 'düzelt değişkenini iki terimin toplamı yap.', 'Döngünün sonunda **önceki = konum** yap. Bunu unutursan fark hep yanlış çıkar.'] },
          ],
          only: ['motorlar', 'dur', 'bekle', 'hesap', 'sinirla', 'konum', ...VARS, 'yaz'],
          start: prog([M('ata', { v: 'konum', x: M('konum') }), M('ata', { v: 'düzelt', x: calc(V('konum'), '/', 25) }), M('motorlar', { l: calc(85, '+', V('düzelt')), r: calc(85, '-', V('düzelt')) }), M('bekle', { s: 0.01 })], { vars: ['konum', 'önceki', 'düzelt'] }),
          checks: [
            { t: '“önceki” değeri saklandı', f: (x) => (x.state.mode === 'kod' ? /onceki|prev|son/i.test(x.code) : JSON.stringify(x.state.prog).includes('"önceki"') && x.assigns('önceki')) },
            { t: 'Tur tamamlandı', f: (x) => x.st.laps >= 1, v: (x) => `${n1(x.st.bestLap ?? x.time)} s` }, { t: '9,8 saniyeden kısa', f: (x) => x.st.bestLap != null && x.st.bestLap < 9.8 }],
          fail: (x) => (x.st.collisions ? 'Çizgiden çıktı. D terimini büyüt ya da hızı biraz düşür.' : x.st.bestLap != null && x.st.bestLap >= 9.8 ? 'Tur 9,8 saniyeyi geçti. D terimini ekle ve temel hızı artır.' : null),
          hints: ['düzelt = (konum ÷ 25) + ((konum − önceki) ÷ 3).', 'Döngünün sonuna “önceki = konum yap” ekle. Sonra 85 olan temel hızı 100 yap.'],
          sol: prog([M('ata', { v: 'konum', x: M('konum') }), M('ata', { v: 'düzelt', x: calc(calc(V('konum'), '/', 25), '+', calc(calc(V('konum'), '-', V('önceki')), '/', 3)) }), M('motorlar', { l: calc(100, '+', V('düzelt')), r: calc(100, '-', V('düzelt')) }), M('ata', { v: 'önceki', x: V('konum') }), M('bekle', { s: 0.01 })], { vars: ['konum', 'önceki', 'düzelt'] }),
          after: 'Üçüncü terim olan integral (I) kalıcı hatayı siler. Çizgi izlemede çoğu zaman gerekmez, çünkü hata zaten iki yana gidip gelir.',
        },
        {
          id: 'kavsak', title: 'Kavşakta dön', en: 'Turn at a junction', bot: 'okul', track: 'o-kavsak', secs: 30,
          goal: 'İkinci kavşakta sola dön ve çizginin sonuna ulaş.',
          text: [
            { p: 'Çizgiyi kesen ikinci bir çizgi **kavşak**tır. Robot kavşağın üstündeyken iki sensör de siyah görür. Önceki tablodaki dördüncü satır buydu.' },
            { p: 'Depo robotları adresi böyle bulur: “ikinci kavşakta sola, üçüncü rafta dur”. Bunun için kavşakları **saymak** gerekir.' },
            { steps: ['Döngünün en başında sor: sol siyah **ve** sağ siyah mı?', 'Evetse kavşak sayısını 1 artır. Sayı 2 olduysa 6 cm ilerle ve 90° sola dön, değilse 5 cm ilerleyip kavşaktan çık.', 'Hayırsa bildiğin iki sensörlü izlemeyi yap.'] },
            { box: 'note', title: 'Neden 6 cm ilerliyoruz?', text: 'Sensörler tekerleklerin önündedir. Sensörler kavşağa değdiğinde robotun dönüş merkezi hâlâ geridedir. Önce ilerlemezsen dönüşten sonra yeni çizginin yanına düşersin.' },
          ],
          only: ['motorlar', 'ileri', 'dur', 'bekle', 'ilericm', 'donderece', ...LOGIC, 'cizgi', ...VARS, 'bip'],
          start: prog([follow2(50)], { vars: ['kavşak'] }),
          checks: [
            { t: 'Kavşaklar sayıldı', f: (x) => x.uses(['artir', 'ata'], /kavsak\s*(\+\+|\+=|=)|sayac|say\w*\s*(\+\+|\+=)/i) },
            { t: 'Sola dönüp çizginin sonuna ulaşıldı', f: (x) => x.st.goal, v: (x) => `${n0(x.st.distance)} cm` }],
          fail: noHit,
          hints: ['Dışarıya bir “eğer … değilse” koy. Koşulu: “ve” bloğu → sol çizgi sensörü, sağ çizgi sensörü.', 'İzleme bloklarının hepsini bu bloğun “değilse” bölümüne taşı.'],
          sol: prog([
            M('egerdegil', { k: M('mantik', { a: M('cizgi', { y: 'sol' }), op: '&&', b: M('cizgi', { y: 'sag' }) }), b: [
              M('artir', { v: 'kavşak', x: 1 }),
              M('egerdegil', { k: cmp(V('kavşak'), '==', 2), b: [M('ilericm', { d: 6 }), M('donderece', { d: 90, y: 'sol' })], e: [M('ilericm', { d: 5 })] }),
            ], e: [follow2(50)] }),
          ], { vars: ['kavşak'] }),
          after: 'Program artık kaçıncı kavşakta olduğunu **hatırlıyor**. Son bölümde bu fikri büyütüp durum makinesi yapacaksın.',
        },
      ],
    },
    // ------------------------------------------------------------------ 5
    {
      id: 'yol', title: 'Yolunu bul', en: 'Find the way', icon: 'compass',
      steps: [
        {
          id: 'koridor', title: 'Duvara paralel git', en: 'Run parallel to a wall', bot: 'duvar', track: 'corridor', secs: 40,
          goal: 'Virajlı koridorun sonuna duvarlara çarpmadan ulaş.',
          text: [
            { p: 'Sağ yandaki sonar duvara uzaklığı ölçer. Koridor 50 cm geniş olduğuna göre sağ duvara **17 cm** kalması robotu ortada tutar.' },
            { formula: 'düzeltme = K · (sağ mesafe − 17)' },
            { p: 'Sonuç artıysa robot duvardan uzaktır, sağa kıvrılmalıdır: sol motora ekle, sağdan çıkar. Virajda yan sonar bir an çok uzak ölçebilir. **arasında tut** bloğuyla düzeltmeyi sınırla.' },
            { p: 'Önde duvar varsa yan sonar bunu görmez. Ön mesafe 22 cm’nin altına inerse sola dön.' },
          ],
          only: ['motorlar', 'ileri', 'sola', 'saga', 'dur', 'bekle', ...LOGIC, 'mesafe', ...VARS, 'yaz'],
          start: prog([M('ata', { v: 'düzelt', x: calc(calc(M('mesafe', { y: 'sag' }), '-', 17), '*', 2) }), M('motorlar', { l: calc(50, '+', V('düzelt')), r: calc(50, '-', V('düzelt')) })], { vars: ['düzelt'] }),
          checks: [{ t: 'Koridorun sonuna ulaşıldı', f: (x) => x.st.goal, v: (x) => `${n0(x.st.distance)} cm` }],
          fail: noHit,
          hints: ['Düzeltmeyi −25 ile 25 arasında tut.', 'Kazancı 3 yap, temel hızı 45’e indir. Eğer ön mesafe < 22 ise sola dön %40; değilse düzeltmeli sürüş.'],
          sol: prog([
            M('ata', { v: 'düzelt', x: M('sinirla', { x: calc(calc(M('mesafe', { y: 'sag' }), '-', 17), '*', 3), a: -25, b: 25 }) }),
            M('egerdegil', { k: cmp(M('mesafe', { y: 'on' }), '<', 22), b: [M('sola', { v: 40 })], e: [M('motorlar', { l: calc(45, '+', V('düzelt')), r: calc(45, '-', V('düzelt')) })] }),
          ], { vars: ['düzelt'] }),
          after: 'Sensör anlık olarak saçmaladığında onu sınırlamak, robotun saçmalamasını önler. Gerçek robotlarda bu sık kullanılır.',
        },
        {
          id: 'labirent', title: 'Labirent: sağ el kuralı', en: 'Maze: right-hand rule', bot: 'duvar', track: 'maze', secs: 90,
          goal: 'Labirentin çıkışına ulaş.',
          text: [
            { p: 'Labirentte sağ elini duvardan ayırmadan yürürsen çıkışa ulaşırsın. Kural, bütün duvarlar birbirine bağlıysa her zaman işler.' },
            { p: 'Robot için kural üç satırdır:' },
            { steps: ['**Sağ açıksa** (sağ mesafe 45 cm’den büyük): sağa doğru yay çiz. Sol %55, sağ %20.', '**Sağ kapalı, ön de kapalıysa** (ön mesafe 24 cm’den küçük): yerinde sola dön.', '**Yalnız sağ kapalıysa**: duvara paralel ilerle.'] },
            { box: 'tip', text: 'Yay çizmek, durup 90° dönmekten daha güvenlidir: robot köşeyi dönerken sağ sonar duvarı yeniden görür ve yay kendiliğinden biter.' },
          ],
          only: ['motorlar', 'ileri', 'sola', 'saga', 'dur', 'bekle', ...LOGIC, 'mesafe', ...VARS, 'yaz'],
          start: prog([M('egerdegil', { k: cmp(M('mesafe', { y: 'on' }), '<', 24), b: [M('sola', { v: 45 })], e: [M('ileri', { v: 45 })] })]),
          checks: [{ t: 'Çıkışa ulaşıldı', f: (x) => x.st.goal, v: (x) => `${n0(x.st.distance)} cm` }],
          fail: (x) => x.st.collisions > 2 && 'Robot duvarlara üç kez çarptı. Hızı düşür ya da ön mesafe eşiğini büyüt.',
          hints: ['En dışta sağ mesafeye bak: > 45 ise motorlar sol %55, sağ %20. “değilse” içinde ön mesafeye bak.', 'Duvara paralel sürüş: sol motor 45 + (sağ mesafe − 20), sağ motor 45.'],
          sol: prog([
            M('egerdegil', { k: cmp(M('mesafe', { y: 'sag' }), '>', 45), b: [M('motorlar', { l: 55, r: 20 })], e: [
              M('egerdegil', { k: cmp(M('mesafe', { y: 'on' }), '<', 24), b: [M('sola', { v: 45 })], e: [
                M('motorlar', { l: calc(45, '+', calc(M('mesafe', { y: 'sag' }), '-', 20)), r: 45 }),
              ] }),
            ] }),
          ]),
          after: 'Sağ el kuralı en kısa yolu bulmaz. Kısa yol için robotun haritayı çıkarması gerekir; bunu mikro fare projesinde görebilirsin.',
        },
        {
          id: 'nokta', title: 'Koordinatla git', en: 'Go by coordinates', bot: 'okul', track: 'odometry', secs: 40,
          goal: 'A, B ve C noktalarından sırayla geç.',
          text: [
            { p: 'Bu alanda çizgi de duvar da yol göstermez. Robotun önünde **x** ekseni, sağında **y** ekseni olduğunu düşün. A (80, 0), B (120, 60), C (40, 90).' },
            { p: 'İki nokta arasındaki yol ve yön, dik üçgenden bulunur:' },
            { formula: 'yol = √(Δx² + Δy²)\nyön = atan2(Δy, Δx)' },
            { table: { head: ['Parça', 'Δx', 'Δy', 'Yol', 'Yön', 'Dönüş'], rows: [['Başla → A', '80', '0', '80 cm', '0°', '0°'], ['A → B', '40', '60', '72 cm', '56°', '56° sağa'], ['B → C', '−80', '30', '85 cm', '159°', '**?**']] } },
            { p: 'Son dönüş, yeni yön ile şimdiki yönün farkıdır.' },
          ],
          only: ['ilericm', 'donderece', 'bekle', 'dur', 'bip'], start: once([M('ilericm', { d: 80 })]),
          checks: [{ t: 'A, B ve C noktalarından geçildi', f: (x) => x.st.checkpoints >= 3, v: (x) => `${x.st.checkpoints} / 3` }],
          fail: noHit,
          hints: ['159 − 56 = 103° sağa.', '80 cm → 56° sağa → 72 cm → 103° sağa → 85 cm.'],
          sol: once([M('ilericm', { d: 80 }), M('donderece', { d: 56 }), M('ilericm', { d: 72 }), M('donderece', { d: 103 }), M('ilericm', { d: 85 })]),
          after: 'Robotun konumunu tekerlek dönüşünden hesaplamasına **odometri** denir. Hata her adımda birikir; uzun yolda başka bir sensörle düzeltmek gerekir.',
        },
        {
          id: 'durum', title: 'Durum makinesi', en: 'State machine', bot: 'okul', track: 'o-duvar', secs: 40,
          goal: 'Duvarla başlangıç arasında iki kez gidip gel. Duvara yaklaşınca ses çıkar.',
          text: [
            { p: 'Robotun yaptığı iş anlara göre değişiyorsa programı **durumlara** böl. Her durumda ne yapacağını ve hangi olayda başka duruma geçeceğini yaz.' },
            { table: { head: ['Durum', 'Yaptığı iş', 'Geçiş koşulu'], rows: [['0: git', 'ileri sür', 'ön mesafe < 25 → ses çal, durum = 1'], ['1: dön', 'geri sür', 'ön mesafe > 150 → durum = 0']] } },
            { p: '**durum** adlı bir değişken yap. Döngü her dönüşte önce “hangi durumdayım?” diye sorsun.' },
          ],
          only: [...TURN, ...LOGIC, 'mesafe', ...VARS, ...OUT], start: prog([M('eger', { k: cmp(V('durum'), '==', 0), b: [M('ileri', { v: 55 })] })], { vars: ['durum'] }),
          checks: [
            { t: 'Duvara iki kez yaklaşıldı', f: (x) => (x.mem.near || 0) >= 2, v: (x) => `${x.mem.near || 0} / 2` },
            { t: 'İki kez geri dönüldü', f: (x) => (x.mem.far || 0) >= 2, v: (x) => `${x.mem.far || 0} / 2` },
            { t: 'Ses çalındı', f: (x) => x.tone }],
          each: (x) => {
            const m = x.mem;
            if (m.s !== 1 && x.front < 30) (m.s = 1), (m.near = (m.near || 0) + 1);
            if (m.s === 1 && x.front > 130) (m.s = 0), (m.far = (m.far || 0) + 1);
          },
          fail: noHit,
          hints: ['İki “eğer” yan yana: durum = 0 ise … ve durum = 1 ise …', 'Her eğerin içine ikinci bir eğer koy: koşul gerçekleşince “durum = 1 yap” ya da “durum = 0 yap”.'],
          sol: prog([
            M('egerdegil', { k: cmp(V('durum'), '==', 0), b: [M('ileri', { v: 55 }), M('eger', { k: cmp(M('mesafe', { y: 'on' }), '<', 27), b: [M('bip', { f: 880, s: 0.2 }), M('ata', { v: 'durum', x: 1 })] })], e: [M('geri', { v: 55 }), M('eger', { k: cmp(M('mesafe', { y: 'on' }), '>', 150), b: [M('ata', { v: 'durum', x: 0 })] })] }),
            M('bekle', { s: 0.02 }),
          ], { vars: ['durum'] }),
          after: 'Asansör, trafik ışığı ve çamaşır makinesi de durum makinesidir. Yeni bir davranış eklemek, yeni bir durum eklemek demektir.',
        },
      ],
    },
    // ------------------------------------------------------------------ 6
    {
      id: 'c', title: 'Bloktan C koduna', en: 'From blocks to C', icon: 'code',
      steps: [
        {
          id: 'oku', title: 'Hazır kodu değiştir', en: 'Edit existing code', bot: 'okul', track: 'o-duz', secs: 8, mode: 'kod',
          goal: 'C kodundaki iki sayıyı değiştirip yeşil şeritte (92–108 cm) dur.',
          text: [
            { p: 'Bloklar perde arkasında C koduna çevrilir. Bu adımda doğrudan C ile çalışıyorsun.' },
            { table: { head: ['Satır', 'Anlamı'], rows: [['`void setup() { … }`', 'kart açılınca bir kez çalışır'], ['`void loop() { … }`', 'sürekli baştan çalışır'], ['`motorlar(60, 60);`', 'iki motoru %60 hızla ileri sürer'], ['`delay(1000);`', '1000 milisaniye bekler']] } },
            { p: 'Her komut **noktalı virgülle** biter. Unutursan program derlenmez ve hata satırı işaretlenir.' },
            { box: 'tip', text: '`delay(1000)` içindeki sayıyı değiştir. Birimi milisaniyedir: 2 saniye = 2000.' },
          ],
          start: once([M('ileri', { v: 60 }), M('bekle', { s: 1 }), M('dur')]),
          checks: [{ t: 'Başlangıçtan 92–108 cm uzakta', live: true, f: (x) => x.dx >= 92 && x.dx <= 108, v: (x) => `${n0(x.dx)} cm` }, stopped],
          hints: ['delay(2000) yap.'],
          sol: once([M('ileri', { v: 60 }), M('bekle', { s: 2 }), M('dur')]),
          after: '“Bloklar” sekmesine dönüp aynı programın iki yazılışını karşılaştırabilirsin.',
        },
        {
          id: 'yaz', title: 'Kendi fonksiyonunu yaz', en: 'Write your own function', bot: 'okul', track: 'o-alan', secs: 16, mode: 'kod',
          goal: 'Eksik `kose()` fonksiyonunu yaz: robot kare çizip başladığı yere 25 cm’den yakın dönsün.',
          text: [
            { p: 'Bir motorun yönünü iki pin belirler. İkisinden biri HIGH olunca motor o yöne döner, ikisi de LOW olunca durur. Hızı `analogWrite` verir: 0–255.' },
            { p: 'Fonksiyonun parantez içindeki değerlerine **parametre** denir. `surus(150, -150)` sol tekerleği ileri, sağı geri sürer.' },
            { p: '`kose()` fonksiyonuna üç satır yaz: yerinde sağa dön, bekle, dur.' },
          ],
          code: `// Kare: 4 kez ileri git ve köşede dön
void surus(int sol, int sag) {
  digitalWrite(7, sol > 0);  digitalWrite(8, sol < 0);
  digitalWrite(9, sag > 0);  digitalWrite(10, sag < 0);
  analogWrite(5, abs(sol));
  analogWrite(6, abs(sag));
}

void kose() {
  // buraya yaz: yerinde sağa dön, bekle, dur
}

void setup() {
  for (int p = 5; p <= 10; p++) pinMode(p, OUTPUT);
  for (int i = 0; i < 4; i++) {
    surus(150, 150);
    delay(1000);
    surus(0, 0);
    delay(300);
    kose();
    delay(300);
  }
}

void loop() {}
`,
          checks: [
            { t: 'En az 150 cm yol', f: (x) => x.st.distance >= 150, v: (x) => `${n0(x.st.distance)} cm` },
            { t: 'Toplam 330–390° dönüş', live: true, f: (x) => Math.abs(x.turn) >= 330 && Math.abs(x.turn) <= 390, v: (x) => `${n0(Math.abs(x.turn))}°` },
            { t: 'Başlangıca 25 cm’den yakın', live: true, f: (x) => x.st.distance > 100 && x.dist < 25, v: (x) => `${n0(x.dist)} cm` }, stopped],
          fail: noHit,
          hints: ['surus(130, -130); delay(…); surus(0, 0);', 'delay için 350 ile 450 arasını dene.'],
          solCode: (code) => code.replace('  // buraya yaz: yerinde sağa dön, bekle, dur', '  surus(128, -128);\n  delay(400);\n  surus(0, 0);'),
          after: 'Aynı işi yapan satırları fonksiyona toplamak, blok kodlamadaki “kendi bloğun” ile aynıdır.',
        },
        {
          id: 'millis', title: 'Beklemeden iki iş', en: 'Two jobs without waiting', bot: 'okul', track: 'o-duvar', secs: 14, mode: 'kod',
          goal: 'LED her yarım saniyede yanıp sönsün ve robot aynı anda duvara 15–30 cm kala dursun.',
          text: [
            { p: '`delay(500)` kartı yarım saniye uyutur. Bu sürede robot sonarı okuyamaz ve %60 hızla 25 cm kör gider.' },
            { p: 'Çözüm saate bakmaktır. `millis()` kart açıldığından beri geçen milisaniyeyi verir:' },
            { code: 'if (millis() - onceki >= 500) {\n  onceki = millis();\n  // yarım saniyede bir yapılacak iş\n}' },
            { p: 'Döngü hiç durmaz, her dönüşte “vakti geldi mi?” diye bakıp geçer. Programı bu kalıba çevir.' },
          ],
          code: `// LED yanıp sönsün, robot duvardan önce dursun
unsigned long onceki = 0;
bool led = false;

void surus(int sol, int sag) {
  digitalWrite(7, sol > 0);  digitalWrite(8, sol < 0);
  digitalWrite(9, sag > 0);  digitalWrite(10, sag < 0);
  analogWrite(5, abs(sol));
  analogWrite(6, abs(sag));
}

int mesafe() {
  digitalWrite(11, HIGH);
  delayMicroseconds(10);
  digitalWrite(11, LOW);
  long us = pulseIn(12, HIGH, 30000);
  return us == 0 ? 400 : us / 58;
}

void setup() {
  for (int p = 5; p <= 11; p++) pinMode(p, OUTPUT);
  pinMode(12, INPUT);
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(500);
  digitalWrite(LED_BUILTIN, LOW);
  delay(500);

  if (mesafe() < 28) surus(0, 0);
  else surus(150, 150);
}
`,
          checks: [
            { t: 'LED en az 6 kez değişti', f: (x) => (x.mem.led || 0) >= 6, v: (x) => `${x.mem.led || 0}` },
            { t: 'Duvara 15–30 cm', live: true, f: (x) => x.front >= 15 && x.front <= 30, v: (x) => `${n0(x.front)} cm` }, stopped],
          each: (x) => {
            if (x.mem.on !== undefined && x.mem.on !== x.led) x.mem.led = (x.mem.led || 0) + 1;
            x.mem.on = x.led;
          },
          fail: noHit,
          hints: ['İki delay satırını sil. Yerine metindeki kalıbı koy, içinde led = !led; ve digitalWrite(LED_BUILTIN, led); olsun.'],
          solCode: (code) => code.replace(/ {2}digitalWrite\(LED_BUILTIN, HIGH\);[\s\S]*?delay\(500\);\n[\s\S]*?delay\(500\);\n/, '  if (millis() - onceki >= 500) {\n    onceki = millis();\n    led = !led;\n    digitalWrite(LED_BUILTIN, led);\n  }\n'),
          after: 'Sensör okuyan, motor süren ve ışık yakan her robot bu kalıbı kullanır. Bir işin beklemesi ötekini durdurmaz.',
        },
      ],
    },
  ],
};

/** Köşe sayacı: dönüş hızı bir süre yüksek kalıp düşünce bir köşe sayılır. */
function countTurns(x) {
  const m = x.mem;
  const spin = Math.abs(x.R.w) > 0.8 && Math.abs(x.R.v) < 12;
  if (spin && !m.spin) m.from = x.turn;
  if (!spin && m.spin && Math.abs(x.turn - m.from) > 20) m.n = (m.n || 0) + 1;
  m.spin = spin;
  x.turns = m.n || 0;
}

/** Koşullara verilen bağlam. */
export function robotContext({ w, sim, board, map, state, code, uses }) {
  const R = w.robot;
  const s = w.track.start;
  const st = sim?.states.get(board?.id);
  const pins = st?.pins;
  let tone = false;
  if (pins) for (const p of pins.values()) if (p.tone > 0) tone = true;
  const led = pins?.get(13);
  const c = Math.cos(s.th);
  const n = Math.sin(s.th);
  return {
    w, R, st: w.stats, state, code, uses,
    time: w.stats.time,
    moving: Math.abs(R.v) > 1.2 || Math.abs(R.w) > 0.12,
    th: R.th,
    turn: 0,
    dx: (R.x - s.x) * c + (R.z - s.z) * n,
    dy: -(R.x - s.x) * n + (R.z - s.z) * c,
    dist: Math.hypot(R.x - s.x, R.z - s.z),
    front: map?.sonars?.length ? w.sonar(0) : 400,
    gap: w.stats.follow?.gap ?? 0,
    serial: (st?.serial || []).map((l) => (typeof l === 'string' ? l : l.text ?? '')),
    tone,
    led: !!led && led.mode === 'out' && (led.value > 0 || led.duty > 0),
    turns: 0,
    assigns: (name) => JSON.stringify(state?.prog || {}).includes(`"t":"ata","a":{"v":"${name}"`),
  };
}
