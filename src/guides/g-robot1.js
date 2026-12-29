// Kod rehberleri: robotik temel projeleri (çizgi, engel, labirent, sumo, denge, kumanda, robot kol, enkoder).
// Biçim: src/ui/guide-view.js · ölçüm: scripts/guide-lab.mjs. Kumandalı projelerin ölçümleri betikle gönderilen komutlarla alındı.
export default {
  'Çizgi izleyen robot': {
    nasil: [
      { p: 'Kaldırımdaki kabartmalı sarı şeridi gözün kapalı izlediğini düşün: şerit iki ayağının arasındaysa düz yürürsün. Sol ayağın kabartıya basarsa sağa kaymışsın demektir, sola dönersin. Bu robotun iki ayağı, burnunun altındaki iki TCRT5000 sensörüdür.' },
      { p: 'Sensör yere kızılötesi ışık yollar. Beyaz zemin ışığı geri yansıtır ve çıkış LOW olur. Siyah bant ışığı yutar, çıkış HIGH olur. İki sensörün her biri yalnız evet ya da hayır der; ikisinin birlikte dört hâli vardır:' },
      { table: { head: ['Sol', 'Sağ', 'Ne demek?', 'Ne yapıyor?'], rows: [
        ['beyaz', 'beyaz', 'Bant iki sensörün arasında', 'Düz gider (150 / 150)'],
        ['siyah', 'beyaz', 'Robot sağa kaymış', 'Sola döner (−70 / 170)'],
        ['beyaz', 'siyah', 'Robot sola kaymış', 'Sağa döner (170 / −70)'],
        ['siyah', 'siyah', 'Kesişim ya da enine bant', 'Düz geçer'],
      ] } },
      { h: 'Robot neden zikzak çiziyor?' },
      { p: 'Sensörler ortadan 2,2 cm yana takılıdır, bandın yarı genişliği 1,25 cm’dir. Arada yaklaşık 1 cm boşluk kalır: robot bu kadar kaymadan hata yaptığını bilemez. Bilince de tek bir düzeltme gücü vardır, az ya da çok dönmeyi seçemez. Bu yüzden virajı küçük düzeltmelerle, kırık bir çizgi gibi alır. Buna **aç-kapa denetim** denir; evdeki termostatlı ısıtıcı da böyle çalışır.' },
      { formula: 'iki okuma arasındaki yol = hız · döngü süresi', where: ['hız: düz yolda yaklaşık 52 cm/s', 'döngü süresi: `delay(2)` ile yaklaşık 0,002 s → 0,1 cm', '`delay(100)` olsaydı 0,1 s → 5,2 cm, yani bandın iki katı'] },
      { box: 'note', title: 'Sensörler neden önde?', text: 'Sensörler tekerleklerin 8 cm önündedir. Bant virajda yana kaçtığında önce sensör görür, robot dönmeye başladığında tekerlekler hâlâ bandın üstündedir. Sensörler tekerleklerin hizasında olsaydı robot virajı ancak bandın dışına çıktıktan sonra fark ederdi.' },
    ],
    akis: [
      ['bas', 'Başla: motor ve sensör pinleri'],
      ['is', 'İki sensörü oku (siyah = 1)'],
      ['eger', 'Yalnız sol mu siyah?', 'Sola dön: −70 / 170'],
      ['eger', 'Yalnız sağ mı siyah?', 'Sağa dön: 170 / −70'],
      ['is', 'Düz git: 150 / 150'],
      ['don', '2 ms bekle, başa dön'],
    ],
    kod: [
      { at: 'void motorlar(int sol, int sag)', n: 4, t: 'Tek komutla iki motor', d: 'L298N her motor için iki yön ucu (IN1, IN2) ve bir hız ucu (ENA) ister. Bu işlev altı pini tek satıra indirir: sayının **işareti** yönü, **büyüklüğü** PWM’i verir. `abs()` gerekir, çünkü `analogWrite` eksi sayı kabul etmez. İşlev olmasaydı aşağıdaki üç kararın her birine altı satır yazardın.' },
      { at: 'const int SOL = 2, SAG = 3;', n: 2, t: 'Pinler ve hız', d: '`HIZ` 150’dir. Motorlar PWM 85’te yerinden kalkmaz, 90’da kalkar; 150 bu sınırın rahatça üstündedir. Hızı tek yerde tutunca hem düz gidiş hem dönüşteki `HIZ + 20` birlikte değişir.' },
      { at: 'bool s = digitalRead(SOL), r = digitalRead(SAG);', n: 1, t: 'İkisini birlikte oku', d: 'Değerler kararlardan önce bir kez okunup saklanır. Her `if` içinde yeniden okunsaydı iki koşul farklı anlara bakar, robot bir okumada solu, ötekinde sağı siyah görüp tutarsız davranabilirdi.' },
      { at: 'if (s && !r)      motorlar(-70, HIZ + 20);', n: 2, t: 'Kaydığın yana dön', d: 'Bant soldaysa sol teker yavaşça geri, sağ teker hızlı ileri döner; robot burnunu banda çevirir. `&& !r` kısmı kesişim içindir: iki sensör birden siyahsa hangi yana kayıldığı belli değildir, bu satırlar atlanır.' },
      { at: 'else              motorlar(HIZ, HIZ);', n: 1, t: 'Geri kalan her durum', d: 'Tek `else` iki farklı durumu karşılar: ikisi de beyaz (bant ortada) ve ikisi de siyah (kesişim). İkisinde de doğru iş düz gitmektir. Zayıf yanı da buradadır: robot bandı tümüyle kaybederse iki sensör yine beyaz görür ve robot duvara kadar düz gider.' },
      { at: 'delay(2);', n: 1, t: 'Kısa bekleme', d: '2 ms’de robot 1 mm yol alır, bant kaçmaz. Bekleme uzadıkça robot o süre boyunca kör gider; aşağıdaki ikinci deneyde bunun sonucunu göreceksin.' },
    ],
    dene: [
      { t: 'Hızlan', find: 'const int HIZ = 150;', to: 'const int HIZ = 200;', d: 'Sensör okuması bu hıza da yeter. Bant yine kaçmaz, tur kısalır.', olc: 'Tur 14,7 s (ilk kodla 17,8 s), çarpma yok. Hız 80 yapılırsa robot hiç kalkmaz.' },
      { t: 'Sensöre seyrek bak', find: 'delay(2);', to: 'delay(100);', d: 'Robot iki okuma arasında 5,2 cm gider; bant ise 2,5 cm geniştir. Virajda sensör bandın üstünden okuma yapmadan geçer, sonra iki sensör de beyaz görür ve robot düz gider.', olc: 'Tur tamamlanmadı: robot bandı kaybetti ve 10,9 s’de duvara çarptı.' },
      { t: 'Yumuşak dön', find: 'motorlar(HIZ + 20, -70);', to: 'motorlar(HIZ + 20, 60);', d: 'İç teker geri dönmek yerine yavaşça ileri gider. Robot her düzeltmede daha az durur. Bu pistte bütün virajlar sağa olduğu için yalnız sağ dönüş satırını değiştirmek yeter.', olc: 'Tur 15,4 s (ilk kodla 17,8 s), çarpma yok. 60 yerine 110 yazılınca dönüş yetmedi ve robot ilk virajda pistten çıktı.' },
      { t: 'Sensörleri karıştır', find: 'SOL = 2, SAG = 3', to: 'SOL = 3, SAG = 2', d: 'Robot bandı sağda görünce sola döner, yani banttan kaçar. Gerçek robotta iki sensör kablosu yer değiştirdiğinde de aynı şey olur.', olc: 'İlk virajda banttan ayrıldı, 2,6 s’de duvara çarptı.' },
    ],
    ileri: [
      'Son siyah gören sensörü bir değişkende tut. İki sensör 300 ms’den uzun süre beyaz görürse robot o yana dönerek bandı arasın; sonra `delay(100)` deneyini tekrarla.',
      'Düz yolda hızlanan, düzeltme yapınca yavaşlayan bir robot yaz: art arda kaç döngü beyaz görüldüğünü say ve hızı buna göre artır.',
      'Robotu “Sekiz pisti”nde çalıştır. Ortadaki kesişimden geçerken hangi satır çalışıyor?',
    ],
  },

  'Engelden kaçan robot': {
    nasil: [
      { p: 'Karanlık bir odada kolunu öne uzatarak yürüdüğünü düşün. Elin bir şeye değince durur, bir adım geri çekilir, dönüp başka yöne yürürsün. Robotun kolu HC-SR04 sensörüdür ve 45 cm uzunluğundadır.' },
      { p: 'Robot haritayı bilmez, nereden geldiğini de hatırlamaz. Yalnız “önümdeki şey 45 cm’den yakın mı?” sorusuna bakar. Cevap hayırsa düz gider; evetse şu iki hareketi yapar:' },
      { table: { head: ['Hareket', 'Komut', 'Ölçülen sonuç'], rows: [
        ['Geri çekil', '−140, 250 ms', 'Yaklaşık 7 cm geri'],
        ['Sağa dön (en kısa)', '160 / −160, 350 ms', '114°'],
        ['Sağa dön (en uzun)', '160 / −160, 600 ms', '212°'],
      ] } },
      { h: 'Uzaklık nasıl ölçülüyor?' },
      { p: 'Sensör kulağın duymadığı bir ses yollar ve yankıyı bekler. Ses havada 1 cm’yi yaklaşık 29 µs’de alır; gidip geldiği için her santimetre 58 µs tutar.' },
      { formula: 'mesafe = süre / 58', where: ['süre: ECHO ucunun HIGH kaldığı süre (µs)', 'mesafe: engele uzaklık (cm)', 'örnek: 45 cm için 2610 µs'] },
      { box: 'tip', title: 'Neden 45 cm?', text: 'Robotun yarıçapı 9 cm’dir ve sonar yalnız önünü görür. Dönerken yanındaki kutuyu göremez; dönüşe başladığı yerde çevresinde boşluk olmalıdır. 45 cm bu boşluğu bırakır. Aşağıdaki ilk deneyde eşiği küçültünce ne olduğunu ölçtük.' },
    ],
    akis: [
      ['bas', 'Başla: motor ve sonar pinleri'],
      ['is', 'Öndeki uzaklığı ölç (cm)'],
      ['eger', 'Uzaklık < 45 cm mi?', 'Geri çekil, rastgele süre sağa dön'],
      ['is', 'Düz git (130 / 130)'],
      ['don', '20 ms bekle, başa dön'],
    ],
    kod: [
      { at: 'long mesafe(int trig, int echo)', n: 6, t: 'Yankıyı ölç', d: 'TRIG önce LOW yapılır ki darbe temiz başlasın; 10 µs’lik HIGH sensöre “ölç” demektir. `pulseIn` yankı dönene kadar programı bekletir. Yankı hiç gelmezse 0 döndürür ve bu kod 0’ı “engel burnumun dibinde” sayar; alıştırmalarda bunu düzelteceksin.' },
      { at: 'long d = mesafe(TRIG, ECHO);', n: 2, t: 'Tek soru', d: 'Ölçüm bir kez yapılıp `d`’ye yazılır. Aynı değer hem karşılaştırmada hem seri monitörde kullanılır; iki kez ölçülseydi yazdığın sayı karar verdiren sayı olmayabilirdi.' },
      { at: 'Serial.print("Engel: ")', n: 1, t: 'Robot ne gördü?', d: 'Robot beklenmedik bir yerde dönerse nedenini bu satırdan anlarsın: “Engel: 23 cm” yazıyorsa robot engeli geç fark etmiştir. Yazı yalnız engelde gönderilir; her döngüde yazılsaydı ekran dolardı.' },
      { at: 'motorlar(-140, -140); delay(250);', n: 1, t: 'Önce geri', d: 'Robot dönmeden önce kendine yer açar. Çeyrek saniyenin bir bölümü ileri hızı durdurmaya gider, kalanında robot yaklaşık 7 cm geriler.' },
      { at: 'motorlar(160, -160);  delay(350 + random(250));', n: 1, t: 'Rastgele dönüş', d: 'Tekerler ters yönde döner, robot olduğu yerde sağa çevrilir. `random(250)` her seferinde 0–249 ms ekler ve açıyı 114° ile 212° arasında dağıtır. Hep aynı açı, iki engel arasında aynı yolu tekrarlama riski taşır.' },
      { at: 'motorlar(130, 130);', n: 1, t: 'Önün açık', d: '130 yaklaşık 44 cm/s verir. Robot iki ölçüm arasında 1–2 cm gider; 45 cm’lik eşiğin yanında bu küçük bir hatadır.' },
    ],
    dene: [
      { t: 'Engele daha çok yaklaş', find: 'if (d < 45)', to: 'if (d < 20)', d: 'Robot geç döner. Sonarın görmediği yandaki kutulara dönüş sırasında ya da eğik yaklaşırken değer.', olc: '60 s’de 2 çarpma, ilki 19,4 s’de. Eşik 12 cm olunca 6 çarpma. İlk kodla çarpma yok.' },
      { t: 'Geri çekilme', find: 'motorlar(-140, -140); delay(250);', to: 'motorlar(-140, -140); delay(0);', d: 'Robot engelin önünde hemen döner. Eşik 45 cm olduğu hâlde köşelerde dönecek yer kalmaz.', olc: '60 s’de 3 çarpma, ilki 15,6 s’de.' },
      { t: 'Rastgeleliği kaldır', find: 'delay(350 + random(250));', to: 'delay(350);', d: 'Her dönüş 114° olur. Bu parkurda engeller düzensiz dizildiği için robot yine dolaşır; kısır döngü ancak iki yüzün karşılıklı durduğu yerde çıkar.', olc: 'Bu pistte fark etmedi: 60 s’de çarpma yok, yol 16,5 m (ilk kodla 15,4 m).' },
      { t: 'Hızlı git', find: 'motorlar(130, 130);', to: 'motorlar(220, 220);', d: 'Hız 44’ten 67 cm/s’ye çıkar. 45 cm’lik eşik bu hıza da yeter, robot daha çok yer gezer.', olc: '60 s’de 20,4 m yol (ilk kodla 15,4 m), çarpma yok.' },
    ],
    ileri: [
      '`if (d < 45)` koşulunu, 0 okunan ölçümü yok sayacak biçimde değiştir. Yankısı gelmeyen bir ölçümü bilerek nasıl üretirsin?',
      'Dönüş yönünü de rastgele seç: `random(2)` ile sağa ya da sola dön. Robotun izi parkurun daha çok yerine yayılıyor mu?',
      'Uzaklık 90 cm’nin altına inince yavaşlayan, 45 cm’de dönen iki kademeli bir kural yaz ve `220` deneyini onunla tekrarla.',
    ],
  },

  'Labirent çözen robot': {
    nasil: [
      { p: 'Mısır tarlasından yapılmış bir labirentte kaybolduğunu düşün. Sağ elini duvara koy ve hiç kaldırmadan yürü: duvarlar dış çerçeveye bağlıysa er geç çıkışa varırsın. Buna **sağ el kuralı** denir. Robotun sağ eli, sağa bakan ikinci HC-SR04’tür.' },
      { p: 'Her turda iki uzaklık ölçülür ve üç durumdan biri seçilir. Sıra önemlidir, çünkü iki durum aynı anda doğru olabilir:' },
      { table: { head: ['Sıra', 'Ölçüm', 'Anlamı', 'Hareket'], rows: [
        ['1', 'Sağ > 45 cm', 'Sağda yol açıldı', 'Sağa sap (170 / 70)'],
        ['2', 'Ön < 22 cm', 'Önüm kapalı', 'Yerinde sola dön'],
        ['3', 'İkisi de değil', 'Yanımda duvar var', 'Duvarı 20 cm’den izle'],
      ] } },
      { h: 'Duvarı izlemek: oransal düzeltme' },
      { p: 'Robot duvara çok yaklaşınca sola, uzaklaşınca sağa kıvrılır; ne kadar uzaksa o kadar çok. Buna **oransal denetim** ya da kısaca P denir.' },
      { formula: 'd = 3 · (sağ − 20)', where: ['sağ: sağdaki duvara uzaklık (cm)', 'd: sol motora eklenen, sağ motordan çıkarılan PWM; en çok ±45', 'örnek: sağ 25 cm ise d = 15, motorlar 165 ve 135 alır'] },
      { p: 'Pistte ölçtüğümüz sağ uzaklık 20’de sabit kalmaz: 24, 11, 33, 13, 31 cm diye dalgalanır. Robot 20 cm’ye vardığında burnu hâlâ duvara dönüktür, P o anda sıfır düzeltme verir ve robot hedefi geçer. Koridor 60 cm geniş olduğu için bu dalga çarpmaya yol açmaz.' },
      { box: 'warn', title: 'Kuralın sınırı', text: 'Çıkış, dış duvara bağlı olmayan bir adanın içindeyse sağ el kuralı işe yaramaz: robot aynı duvarın çevresinde dönüp durur.' },
    ],
    akis: [
      ['bas', 'Başla: motorlar ve iki sonar'],
      ['is', 'Önce önü, sonra sağı ölç'],
      ['eger', 'Sağ > 45 cm mi?', 'Sağa sap (170 / 70)'],
      ['eger', 'Ön < 22 cm mi?', 'Yerinde sola dön'],
      ['is', 'hata = sağ − 20; d = 3 · hata (±45)'],
      ['is', 'Sol 150 + d, sağ 150 − d'],
      ['don', '15 ms bekle, başa dön'],
    ],
    kod: [
      { at: 'const int T1 = 11, E1 = 12;', n: 3, t: 'İki sonar, bir hedef', d: 'Ön ve sağ sensörün pinleri ayrı adlandırılır; karışırlarsa robot önündeki duvarı yanında sanır. `HEDEF` 20 cm’dir: sensörden duvara 20 cm varken robotun ortası duvardan 26 cm uzaktadır, 60 cm’lik koridorun hemen hemen ortası.' },
      { at: 'long on = mesafe(T1, E1);', n: 2, t: 'Art arda ölç', d: 'İki sonar aynı anda tetiklenmez. İkisi de aynı frekansta ses yollar; birlikte çalışsalar biri ötekinin yankısını kendi yankısı sanırdı. `mesafe` yankıyı bekleyip bittiği için sıra kendiliğinden korunur.' },
      { at: 'if (sag > 45) {', n: 2, t: 'Önce sağa bak', d: 'Sağ el kuralı bu satırdır: yol açıldıysa, önün açık olsa bile sağa sap. 45 cm, hedefin iki katından fazladır; duvar izlerken çıkan 33 cm’lik dalgalar yanlışlıkla “yol açıldı” sayılmaz.' },
      { at: '} else if (on < 22) {', n: 2, t: 'Önün kapalıysa', d: 'Sağ kapalı, ön kapalı: geriye sol kalır. Tekerler ters yönde döner ve robot olduğu yerde sola çevrilir. Önce bu koşula bakılsaydı robot, sağında yol olan köşelerde bile sola döner ve kural bozulurdu.' },
      { at: 'int hata = sag - HEDEF;', n: 3, t: 'Oransal düzeltme', d: '`constrain` düzeltmeyi ±45’te keser. Sınır olmasaydı sağ duvar 44 cm’deyken d = 72 olur, motorlar 222 ve 78 alır, robot duvara sert dalardı. Düzeltme bir motora eklenip ötekinden çıkarıldığı için ortalama hız 150’de kalır.' },
      { at: 'delay(15);', n: 1, t: 'Yankılar sönsün', d: 'Kısa ara, son ses darbesinin odada sönmesi içindir. Robot 15 ms’de yaklaşık 0,8 cm gider; daha uzun beklemek duvarı izlemeyi geciktirirdi.' },
    ],
    dene: [
      { t: 'Zayıf düzeltme', find: 'constrain(hata * 3, -45, 45)', to: 'constrain(hata * 1, -45, 45)', d: 'Robot duvardan sapınca geç toparlar, köşeye yanlış açıyla girer ve labirentte fazladan dolaşır.', olc: 'Çıkış 34,5 s ve 3 çarpma (ilk kodla 7,7 s, çarpma yok). Kazanç 8 olunca çarpma yok, 9,0 s.' },
      { t: 'Duvardan uzak dur', find: 'const int HEDEF = 20;', to: 'const int HEDEF = 30;', d: 'Sensör 30 cm okurken robotun ortası sağ duvardan 36 cm, soldakinden 24 cm uzaktadır. Dalgalanma sola doğru taşınca yer kalmaz.', olc: '60 s’de çıkış bulunamadı, 6 çarpma; ilki 9,6 s’de.' },
      { t: 'Ön duvarı geç fark et', find: 'on < 22', to: 'on < 12', d: 'Sonar robotun ortasından 7 cm öndedir, gövdenin ucuysa 9 cm’de. 12 cm okunduğunda gövdeyle duvar arasında yaklaşık 10 cm kalmıştır ve robot 50 cm/s ile gelmektedir.', olc: 'Çıkış 10,6 s ve 2 çarpma; ilki 5,1 s’de.' },
      { t: 'Sağa sapma kuralını kapat', find: 'if (sag > 45) {', to: 'if (false) {', d: 'Kural silinince boşluk üçüncü duruma düşer: hata çok büyüktür, d en üst sınır olan 45’e çıkar ve robot yine sağa kıvrılır. Kural, daha dar bir yayla dönmek gerektiğinde işe yarar.', olc: 'Bu labirentte fark etmedi: çıkış yine 7,7 s, çarpma yok.' },
    ],
    ileri: [
      'Hatanın önceki turdaki değerini sakla ve farkını da düzeltmeye kat (D terimi). Seri monitöre `sag` değerini yazdırıp dalgalanmanın küçülüp küçülmediğine bak.',
      'Yan sonarı sola taşı ve kuralı sol ele çevir. Aynı labirentte robot hangi yoldan gidiyor, kaç saniyede çıkıyor?',
      'Robotun her sola dönüşünü sayan ve çıkışta yazdıran bir sayaç ekle. Aynı dönüşü iki kez saymamak için neye dikkat etmelisin?',
    ],
  },
};
