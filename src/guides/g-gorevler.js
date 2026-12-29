// Kod rehberleri: drone atölyesinin uçuş görevleri (biçim: src/ui/guide-view.js, ölçüm: scripts/guide-lab.mjs)
// Ölçümler hazır "5" Freestyle (4S)" tasarımıyla alındı; başka tasarımda sayılar değişir.
export default {
  'mis:halka': {
    nasil: [
      { p: 'İpliği iğne deliğinden geçirirken deliğin kenarında durmazsın, ucu öbür taraftan çıkana kadar itersin. Halka parkuru da böyledir: drone’a halkanın ortasını değil, **arkasındaki** bir noktayı hedef verirsin. Halkanın içinden geçiş, iki nokta arasındaki düz yolun üstünde kendiliğinden olur.' },
      { h: 'Drone nerede olduğunu nasıl biliyor?' },
      { p: 'Konumu uydulardan (**GPS**), yüksekliği hava basıncından (barometre) ölçer. Sana üç sayı verir: X doğuya, Y kuzeye, h yukarıya kaç metre gidildiği. Kalkış noktası (0, 0) sayılır. Verdiğin noktalara **ara nokta** denir.' },
      { p: '`git(x, y, h)` uçuş kartına “oraya uç” der ve varana kadar programı bekletir. Vardı sayılması için drone noktaya 35 cm’den yakın, yüksekliği 25 cm içinde doğru ve hızı 0,6 m/s’nin altında olmalıdır.' },
      { table: { head: ['Halka', 'Merkezi', 'Önündeki nokta', 'Arkasındaki nokta', 'Geçiş yönü'], rows: [
        ['1', '(8, 0, 3)', '(4, 0, 3)', '(12, 0, 3)', 'doğu'],
        ['2', '(16, 8, 4)', '(16, 4, 4)', '(16, 12, 4)', 'kuzey'],
        ['3', '(8, 16, 5)', '(12, 16, 5)', '(4, 16, 5)', 'batı'],
        ['4', '(0, 8, 3)', '(0, 12, 3)', '(0, 4, 3)', 'güney'],
      ] } },
      { p: 'Her nokta halkadan 4 m uzaktadır. Drone hedefe varırken yaklaşık 1 m ileri kaçar ve geri gelir; buna **aşım** denir. Ayrıca GPS de 1 m kadar yanılabilir. Halkanın iç yarıçapı 1,5 m olduğu için bu düzeltmelerin halkanın içinde değil, uzağında bitmesi gerekir.' },
      { formula: 'v = √(2 · a · d)', where: ['v: o anda izin verilen en yüksek hız (m/s)', 'a: frenleme ivmesi; otopilotta 1,5 m/s²', 'd: hedefe kalan yol (m)'] },
      { box: 'warn', title: 'Pervane güvenliği', text: 'Gerçek drone’da kodu ilk kez denerken pervaneleri sök. `kalkis()` motorları birden döndürür ve 5 inçlik pervane eli derin keser. Pervaneli denemede herkes en az 5 m uzakta dursun.' },
    ],
    akis: [
      ['bas', 'Kalk, 3 m’ye yüksel'],
      ['is', 'Halkanın önündeki noktaya uç'],
      ['is', 'Halkanın arkasındaki noktaya uç'],
      ['eger', 'Sırada halka var mı?', 'Yeni halka için aynı iki adımı yap'],
      ['is', 'Kalkış noktasına dön'],
      ['is', 'Pil yüzdesini yaz ve in'],
    ],
    kod: [
      { at: 'hizAyarla(4);', n: 2, t: 'Hız sınırı ve kalkış', d: '`hizAyarla(4)` yatay hızın üst sınırıdır; drone her an 4 m/s gider demek değildir. `kalkis(3)` motorları çalışmaya hazır duruma getirir (**arm**, silahlandırma) ve 3 m’ye çıkar. Bu satır olmadan `git()` çağırırsan program “drone havada değil” hatası verir.' },
      { at: 'git(4, 0, 3);', n: 2, t: '1. halka: önü ve arkası', d: 'İki nokta da Y = 0 ve h = 3 üstündedir; halkanın merkezi de öyle. Yol bu yüzden halkanın tam ortasından geçer. Ön nokta drone’un halkaya karşıdan bakmasını sağlar.' },
      { at: 'git(16, 4, 4);', n: 2, t: '2. halka: yön ve yükseklik değişir', d: 'Drone önce halkanın önüne gelir, orada 4 m’ye çıkmayı bitirir, sonra yalnız kuzeye uçar. Burun da yol yönüne döner; burnun yatay düzlemde dönmesine **yaw** denir. Yükselme ve dönme halkaya girmeden bittiği için geçiş sırasında tek hareket düz ilerlemektir.' },
      { at: 'git(12, 16, 5);', n: 4, t: '3. ve 4. halka', d: 'Aynı kalıp iki kez daha uygulanır. 3. halkadan (h = 5) sonra drone 4. halkanın önüne giderken 3 m’ye iner. Alçalma en çok 1,2 m/s hızla olur; 2 m inmek için yaklaşık 2 saniye gerekir. Köşe noktası bu süreyi verir.' },
      { at: 'git(0, 0, 2);', n: 4, t: 'Eve dönüş ve iniş', d: '`pil()` kalan pil yüzdesini verir. `in()` bulunduğun yere yumuşakça iner ve motorları kapatır. Program iniş bitmeden sona ermez, çünkü `in()` de beklemeli bir komuttur.' },
      { at: 'void loop() {}', n: 1, t: 'loop() neden boş?', d: 'Görev bir kez yapılacak bir iştir; hepsi `setup()` içindedir. Aynı satırları `loop()` içine yazsaydın drone indikten sonra yeniden kalkıp parkuru baştan uçmaya çalışırdı.' },
    ],
    dene: [
      { t: 'Hız sınırını ikiye katla', find: 'hizAyarla(4);', to: 'hizAyarla(8);', d: 'Bir şey değişmez. Noktaların arası 8 m; drone hızlanıp fren yapmak zorunda olduğu için bu kadar kısa yolda zaten 4 m/s’nin üstüne çıkamaz.', olc: 'Süre 58,8 s, puan 100. İlk kodla aynı; en yüksek hız iki koşuda da yaklaşık 4 m/s.' },
      { t: 'Yavaş uç', find: 'hizAyarla(4);', to: 'hizAyarla(2);', d: 'Süre uzar sanırsın ama kısalır. Yavaş gelen drone hedefi daha az aşar, geri dönmekle vakit kaybetmez ve `git()` daha erken biter.', olc: 'Süre 55,0 s (ilk kodda 58,8 s), pil 88 mAh (ilk kodda 95 mAh).' },
      { t: '2. halkanın önündeki noktayı sil', find: '  git(16, 4, 4);\n', to: '', d: 'Drone (12, 0) noktasından (16, 12) noktasına çapraz uçar. Bu çizgi halkanın hizasını merkezden 1,3 m yanda keser; 1,5 m’lik halkada drone’a 20 cm bile kalmaz.', olc: 'Halkaya çarptı (16,4 s), puan 0.' },
      { t: 'İnişi unut', find: '  in();\n', to: '', d: 'Program biter ama drone inmez. Kodun bitmesi motorları durdurmaz: uçuş kartı son hedefte konum tutmayı sürdürür.', olc: '150 s’lik süre dolana kadar havada asılı kaldı: 243 mAh harcandı, puan 50, görev başarısız.' },
    ],
    ileri: [
      'Parkuru ters yönde (4, 3, 2, 1) uçan kodu yaz. Hangi noktalar yer değiştirir? Puanlama sırayı istediği için puan düşer; süreyi karşılaştır.',
      'Noktaları iki diziye koy ve parkuru bir `for` döngüsüyle uç. Kod kaç satır kısaldı?',
      'Ön ve arka noktaları halkaya 4 m yerine 3 m, sonra 2 m uzağa koy. Süre ne kadar kısalıyor, hangisinde halkaya değiyorsun?',
    ],
  },

  'mis:inis': {
    nasil: [
      { p: 'Asansör katta durmadan kapısını açmaz. Hassas inişte de sıra aynıdır: önce pistin üstüne gel, sonra alçal, sallanman dursun, en son in. Bu işleri aynı anda yapmaya çalışırsan yol üstündeki binaya çarparsın ya da kayarak inersin.' },
      { p: 'Pist (18, 12) noktasındadır, yolun ortasında 4 m yüksekliğinde bir depo binası vardır. Kod önce 6 m’den, binanın üstünden geçer.' },
      { h: 'Konum tutma ve GPS hatası' },
      { p: 'Drone havada bir yere bağlı değildir; en küçük eğimde kayar. **Konum tutma**, uçuş kartının “olmam gereken yer ile olduğum yer arasındaki fark ne?” diye sürekli bakıp drone’u o farkı kapatacak yöne eğmesidir. Olduğu yeri GPS’ten öğrenir. GPS ise yanılır: hatası birkaç saniyede ağır ağır gezinir ve 1 m’yi bulabilir.' },
      { p: 'Bu yüzden ekranda `Konum: 17.92, 12.32` yazarken drone gerçekte yaklaşık (18,6; 12,3) noktasındadır. Kod hatasız çalışsa da iniş yeri GPS hatası kadar kayar.' },
      { formula: 'puan = 100 − 60 · (uzaklık − 0,3)', where: ['uzaklık: iniş yerinin pistin merkezine uzaklığı (m)', '0,3 m’den yakına inersen puan 100’dür', '1,5 m’den uzak iniş başarısız sayılır'] },
      { box: 'note', title: 'Gerçekte nasıl çözülür?', text: 'Santimetre gereken işlerde RTK GPS (yerdeki bir istasyonun düzeltme yolladığı GPS) ya da aşağı bakan bir kamerayla görülen iniş işareti kullanılır. “Hareketli araca iniş” görevinde ikinci yöntemi göreceksin.' },
    ],
    akis: [
      ['bas', 'Kalk, 6 m’ye yüksel'],
      ['is', 'Binanın üstünden pistin üstüne uç'],
      ['is', 'Aynı noktada 2 m’ye alçal'],
      ['is', '1,5 s bekle: sallanma dursun'],
      ['is', 'Konumu ekrana yaz'],
      ['is', 'Yumuşak in, motorları kapat'],
    ],
    kod: [
      { at: 'kalkis(6);', n: 2, t: 'Binanın üstünden geçecek yükseklik', d: 'Bina 4 m. Drone’un kendi boyu, barometrenin yanılması ve düz uçarken yaşadığı küçük alçalma için 2 m pay bırakıldı. 4,2 m seçseydin en küçük alçalmada çatıya değerdin.' },
      { at: 'git(18, 12, 6);', n: 1, t: 'Önce yatay', d: 'Yalnız yatay hareket: yükseklik değişmez. Yolu “L” biçiminde ikiye bölmek, alçalmanın engelin üstünde değil arkasında olmasını garanti eder.' },
      { at: 'git(18, 12, 2);', n: 1, t: 'Sonra düşey', d: 'Aynı X ve Y, yalnız h değişir. 2 m’de drone pistin üstüne bir kez daha oturur; `git()` konum ve hız koşulları sağlanana kadar bekler.' },
      { at: 'bekle(1500);', n: 1, t: 'Sallanma dursun', d: '`git()` 35 cm yaklaşınca “vardım” der ve o anda drone hâlâ 0,6 m/s hızla kayıyor olabilir. Bekleme sırasında konum tutma sürer ve kalan hız söner.' },
      { at: 'Serial.print("Konum: ");', n: 4, t: 'Drone nerede olduğunu sanıyor?', d: '`konumX()` ve `konumY()` gerçek yeri değil, GPS ile ivmeölçerden hesaplanan **tahmini** verir. Bu yazıyı sonuçtaki “merkeze uzaklık” ile karşılaştır: aradaki fark GPS hatasıdır.' },
      { at: '  in();', n: 1, t: 'Yumuşak iniş', d: 'Drone 1 m/s ile iner, yere 1,5 m kala 0,4 m/s’ye yavaşlar, yere değdiğini anlayınca motorları kapatır. İnerken de konumunu tutar.' },
    ],
    dene: [
      { t: 'Alçalarak yaklaş', find: 'git(18, 12, 6);', to: 'git(18, 12, 3);', d: 'Drone yatay yolu uçarken bir yandan 3 m’ye alçalır. Binaya vardığında yüksekliği çatının altındadır.', olc: 'Depo binasına çarptı (8,1 s), puan 0.' },
      { t: 'İnme, motorları kapat', find: '  in();', to: '  motorKapat();', d: '`motorKapat()` motorları o anda durdurur. Drone 2 m’den serbest düşer; düşüş hızı √(2 · 9,81 · 2) ≈ 6,3 m/s olur.', olc: 'Yere 6,1 m/s ile çarptı ve kırıldı, puan 0. (`in()` son 1,5 m’yi 0,4 m/s ile iner.)' },
      { t: 'Beklemeyi uzat', find: 'bekle(1500);', to: 'bekle(8000);', d: 'Puan yükselir ama bu bir düzelme değil, şanstır: 6,5 saniye sonra GPS hatası o anda küçüktü. Beklemek GPS’i düzeltmez.', olc: 'Uzaklık 0,29 m, puan 100 (ilk kodda 0,67 m ve 78). Aynı iki kodu 30 farklı GPS hatasıyla uçurunca ikisinin de ortalaması 0,83 m çıktı.' },
      { t: 'Yavaş yaklaş', find: 'hizAyarla(5);', to: 'hizAyarla(2);', d: 'Bu koşuda pistin ortasına daha yakın iner. Yine de tek ölçüme bakıp “yavaş uçmak daha hassas” deme; 30 farklı GPS hatasında ortalama 0,94 m çıktı.', olc: 'Uzaklık 0,17 m, puan 100; süre 23,0 s’den 28,8 s’ye uzadı.' },
    ],
    ileri: [
      'Pistin üstünde 2 saniye boyunca 10 konum ölçümü al ve ortalamasını yazdır. Tek ölçümle arasındaki fark ne kadar?',
      'Binanın üstünden değil yanından dolaşan bir yol yaz: 3 m’de kal, bir ara nokta ekle. Süre ve pil nasıl değişti?',
      '2 m’deki bekleme noktasını 1 m’ye indir. İniş süresi kaç saniye kısalıyor?',
    ],
  },

  'mis:teslimat': {
    nasil: [
      { p: 'Sırt çantası takınca aynı merdiveni çıkmak daha çok güç ister, çantayı bırakınca bir an yukarı fırlayacak gibi olursun. Drone da kalkış ağırlığının %20’si kadar bir paketle uçar, paketi bırakır ve boş döner.' },
      { h: 'İtki ağırlığı taşımak zorunda' },
      { p: 'Pervanelerin yukarı itme kuvvetine **itki** denir. Drone havada sabit durabilsin diye toplam itki toplam ağırlığa eşit olmalıdır.' },
      { formula: 'T = m · g', where: ['T: dört pervanenin toplam itkisi (N)', 'm: drone + paket kütlesi (kg)', 'g: yerçekimi ivmesi, 9,81 m/s²'] },
      { table: { head: ['Durum', 'Kütle', 'Gereken itki'], rows: [
        ['Paketsiz', '0,56 kg', '5,5 N'],
        ['Paketle', '0,67 kg', '6,6 N'],
      ] } },
      { p: 'Paket bırakıldığı anda pervaneler hâlâ 6,6 N itmektedir ama taşınacak yük 5,5 N’a düşmüştür. Drone yukarı kayar. Ölçümde bırakmadan sonraki 1,5 saniyede 30 cm yükseldi; uçuş kartı fazlalığı görüp gazı kıstı ve eski yüksekliğine döndü.' },
      { p: 'Yolun üstünde 5 m’lik bir bina, bırakma alanının yanında 7 m’lik bir ağaç vardır. Kod uzun yolu 7 m’den uçar, yalnız alanın tam üstünde alçalır.' },
      { box: 'warn', title: 'Altında insan olmasın', text: 'Gerçek teslimatta bırakma alanı boş olmalıdır. Pervaneler dönerken paketi elle takma ve alma; önce motorlar kapanır, sonra yaklaşılır.' },
    ],
    akis: [
      ['bas', 'Kalk, 7 m’ye yüksel'],
      ['is', 'Alanın üstüne uç (−10, 24)'],
      ['is', '2 m’ye alçal'],
      ['is', 'Paketi bırak'],
      ['is', 'Önce 7 m’ye yüksel'],
      ['is', 'Evin üstüne dön'],
      ['is', 'İn ve motorları kapat'],
    ],
    kod: [
      { at: 'hizAyarla(5);', n: 2, t: 'Hız ve seyir yüksekliği', d: 'Bina 5 m, seyir 7 m: arada 2 m pay kalır. Paketli drone daha ağır tepki verir, kalkış da uzar; bu yüzden pay cömert seçildi.' },
      { at: 'git(-10, 24, 7);', n: 2, t: 'Üstüne gel, sonra alçal', d: 'İlk satır yatay, ikinci satır düşey harekettir. Tek satırda `git(-10, 24, 2)` yazsaydın drone yol boyunca alçalır ve binanın çatısına değerdi.' },
      { at: 'yukBirak();', n: 1, t: 'Bırakma', d: 'Kanca açılır ve drone o anda hafifler. Komut öncesindeki `git()` beklemeli olduğu için drone alanın üstünde neredeyse durmuştur; hareket hâlinde bıraksaydın paket drone’un hızıyla ileri savrulurdu.' },
      { at: 'Serial.println("Paket bırakıldı");', n: 2, t: 'Önce yüksel', d: '`git(-10, 24, 7)` kodda ikinci kez geçer. Alçalırken gelinen nokta yeniden tırmanma noktası olur: binanın öbür tarafına geçmeden seyir yüksekliğine ulaşılmalıdır.' },
      { at: 'git(0, 0, 7);', n: 2, t: 'Dönüş ve iniş', d: 'Evin üstüne 7 m’den gelinir, sonra `in()` olduğu yere indirir. `git(0, 0, 7)` olmasaydı `in()` drone’u teslimat alanına indirirdi, çünkü bu komut eve dönmeyi bilmez.' },
    ],
    dene: [
      { t: 'Paketi yüksekten bırak', find: '  git(-10, 24, 2);       // paketi alçaktan bırak\n', to: '', d: 'Alçalma ve yeniden yükselme olmadığı için görev kısalır. Ama paket 7 m’den düşer; 3 m’den alçakta bırakmanın 10 puanı gider.', olc: 'Süre 40,9 s’den 33,3 s’ye, pil 72 mAh’ten 58 mAh’e indi; puan 100 yerine 90.' },
      { t: 'Bırakmayı unut', find: '  yukBirak();\n', to: '', d: 'Ekranda “Paket bırakıldı” yazar ama paket hâlâ drone’dadır: yazı bir ölçüm değil, yalnız bir satırdır. Dönüş yolu paketle uçulduğu için pil daha çok harcanır.', olc: '“Paket bırakılmadı”, puan 0. Aynı 40,8 s’lik uçuşta 81 mAh (ilk kodda 72 mAh).' },
      { t: 'Dönerken alçal', find: '  git(0, 0, 7);', to: '  git(0, 0, 3);', d: 'Drone eve uçarken bir yandan 3 m’ye alçalır. Bina yolun ortasındadır; oraya vardığında çatının altına inmiştir.', olc: 'Binaya çarptı (26,5 s), puan 0.' },
      { t: 'Yavaş taşı', find: 'hizAyarla(5);', to: 'hizAyarla(2);', d: 'Yavaş uçmak pil kazandırmaz. Drone havada durmak için bile sürekli güç harcar; uçuş uzadıkça harcanan pil de artar.', olc: 'Süre 53,3 s, pil 93 mAh (ilk kodda 40,9 s ve 72 mAh); puan yine 100.' },
    ],
    ileri: [
      'Bıraktıktan sonra 3 saniye bekle ve her 200 ms’de `irtifa()` yazdır. Drone kaç santimetre yükseliyor, ne kadar sürede geri iniyor?',
      '“Paket bırakıldı” yazısını bir ölçüme bağla: bırakmadan önceki ve sonraki yüksekliği karşılaştır, fark 10 cm’yi geçerse yazdır.',
      'Binanın çevresinden dolaşan, 4 m’de uçan bir yol yaz. Pil tüketimini üstten geçişle karşılaştır.',
    ],
  },
};
