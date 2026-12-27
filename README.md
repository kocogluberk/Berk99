<p align="center"><img src="build/icon.png" width="128" alt="Arcyra logosu"></p>

# Arcyra — 3B devre atölyesi

*(eski adı: Devre 3B)*

Girdiğiniz bilgilere göre bir **elektrik devresi oluşturan** ve bu devre üzerinde **3B olarak oynamanızı** sağlayan Windows masaüstü programı.

## Arayüz yenilemesi

Bütün ekranlar aynı tasarım diline geçti; masaüstü, tablet ve telefonda, koyu ve açık temada aynı kurallar geçerli.

- **Çalışma alanı sekmeye göre değişir (masaüstü):** *Parçalar*, *Projeler*, *Oluştur* ve *Araçlar* açıkken sahne geniş kalır. *Dersler*'de anlatım ve sahne yan yanadır. *Sorular*, *Cihazlar*, *El Kitabı* ve *Tamir* tam genişlikte okuma düzeninde açılır; metin satırları okunabilir uzunlukta kalır. Panelin kenarındaki ince tutamak düzeni değiştirir, seçim sekme başına hatırlanır.
- **İçindekiler** okuma düzeninde solda sabit durur ve okuduğun bölümü işaretler. Her sekme kaldığın yerden açılır; içindeki bir sayfayı açınca baştan başlar.
- **Simgeler:** düğmelerde emoji yerine tek kalemden çıkmış çizgi simgeler var (`src/ui/icons.js`). Cihaz, eşya ve rozet kataloglarındaki resimler bilerek duruyor.
- **Boş tezgâh** ne yapılacağını söyler: hazır proje aç, parça ekle; bir ders açıksa o dersin başlangıç devresini kur.
- **Komut paleti (`Ctrl+K`)** parça, proje, ders, cihaz, El Kitabı bölümü ve aracı birlikte arar; son kullandıkların başta çıkar.
- **Yardım (`?`)** masaüstünde klavye kısayollarını, telefonda dokunma hareketlerini gösterir.
- **Sahne:** masanın kenarı ufukta yumuşakça kaybolur; açık temada sert kenar görünmez.
- **Telefon:** alt çubukta beş düğme var; öteki sekmeler *Daha fazla* menüsünde.

**Aynı işte düzelen hatalar**

- Google Drive bağlı değilken proje adının yanında yeşil "eşitlendi" noktası görünüyordu.
- Raspberry Pi ve Pico'nun Python kodu, kod kartında `main.ino` diye adlandırılıyordu; artık `main.py`.
- Android'de proje açınca panel sahnenin üstünde açık kalıyordu.
- Tesisat'taki mekân önizlemesinde odanın üst kısmı kesiliyordu; kamera artık odayı bütünüyle gösterir.
- Başka bir devre açılırken Canlı Ölçümler eski devrenin kanalını okuyup hata verebiliyordu; düzeltildi.
- Telefonda geniş devrelerin sağ kenarı ekrana değiyordu; kadraj artık devreyi araç çubuğu ile alttaki düğme arasına sığdırır.
- Cihaz ayrıntısı açılınca sayfa listenin ortasında kalıyordu; Tamir kartları hizasız duruyordu.
- "Pi mesafe uyarısı" projesinde HC-SR04'ün 5 V'luk ECHO çıkışı 3,3 V'luk pine doğrudan bağlıydı; araya 1 kΩ / 2 kΩ bölücü kondu.

**Simülatör**

- **5 V → 3,3 V uyarısı:** ESP32, Pico, Raspberry Pi gibi 3,3 V'luk bir kartın pinine fazla gerilim gelince güvenlik modu uyarır ve nasıl düzeltileceğini yazar. Kısa darbeler ve PWM de yakalanır. Mühendislik analizindeki kural denetimi aynı hatayı devreyi çalıştırmadan bulur.
- **SPICE dışa aktarma:** toprağı 0 V'ta olmayan 78xx regülatör ve 555, ngspice'ta yanlış çözülüyordu; düzeltildi.
- **TCA9548A arkasındaki ekranlar:** I2C çoklayıcının kanallarına bağlı LCD ve OLED ekranlar çalışır; aynı adresli iki ekran ayrı içerik gösterir.

## İçerik paketi: proje videoları, çevrimdışı PDF'ler, HD dokular (yalnız masaüstü)

Windows sürümü kurulumla birlikte yaklaşık **1 GB'lık bir içerik paketi** getirir (videolar hariç ~515 MB). Paket olmadan (web, Android) uygulama aynen çalışır; ilgili düğmeler ve videolar yalnız gizlenir. Ayarlar → **İçerik paketi** satırı yüklü içeriği ve boyutu gösterir.

| İçerik | Adet | Boyut | Nerede görünür |
|---|---|---|---|
| Proje videoları (960×540, 8 s) | 348 | ≈ 500 MB | Projeler → ⓘ ayrıntı |
| Parça bilgi kartı PDF'leri | 322 | ≈ 105 MB | Parça kartı başlığı → 📄 |
| Ders PDF'leri | 199 | ≈ 66 MB | Ders → Konu → 📄 |
| Laboratuvar föyü PDF'leri | 352 | sonraki derlemede kesinleşir | Projeler → ⓘ ayrıntı |
| El Kitabı, Tamir ve Soru Bankası PDF'leri | 70 | | ilgili sayfanın üstü |
| HD dokular (4096/2048 px, PBR) | 43 | ≈ 287 MB | Tezgâh, iç tesisat zemini/duvarı, drone ve robot dünyası |

- **HD dokular** yalnız masaüstünde ve **Yüksek** görüntü kademesinde yüklenir. Telefon, dokunmatik ekran ve düşük kademelerde prosedürel dokular kullanılır.
- **Üretim:** `npm run content` (vite build → `scripts/content/textures.py` → `scripts/content/gen.cjs`). Videolar ve PDF'ler uygulamanın kendisi tarafından deterministik olarak çizilir, ffmpeg ile kodlanır. Üretim artımlıdır: yalnız değişen proje/ders/parça yeniden üretilir.
  - Seçenekler: `--only video|pdf`, `--match <düzenli ifade>`, `--limit N`, `--shard k/n`, `--budget <dakika>`, `--manifest-only`.
  - Gerekenler: ffmpeg, Python 3 + numpy + Pillow; ekransız Linux'ta `xvfb-run`.
- **CI:** `build-exe.yml` içeriği dört paralel işte (`content-media`) üretir ve önbellekte tutar; `content` işi dokuları ve manifesti ekler, Windows derlemesi paketi `resources/content` olarak içine alır. İlk çalıştırma birkaç saat sürer; sonrakiler yalnız değişenleri üretir.
- Electron paketi `arcyra-content://` protokolüyle okur (klasör dışına çıkılamaz); PDF'ler sistemin PDF görüntüleyicisinde açılır.
- **Not:** taşınabilir (portable) .exe her açılışta kendini geçici klasöre açtığı için içerik paketiyle büyür ve geç açılır; düzenli kullanım için kurulum (NSIS) sürümü önerilir.

## Anahtarlamalı güç kaynağı entegreleri (LM2575, MC34063A, UC3843, TL494)

| Parça | Ne yapar | Simülasyon |
|---|---|---|
| **LM2575** (3,3 / 5 / 12 / 15 V / ADJ) | 52 kHz tümleşik düşürücü, 1 A | *Hızlı* (ortalama, gerçek zamanlı) ya da *Ayrıntılı* (her darbe) |
| **MC34063A** | Düşürücü, yükseltici, ters çevirici; C_T ile frekans, R_SC ile tepe akım sınırı | Her darbe |
| **UC3843** (3842 / 3844 / 3845) | Akım kipli denetleyici; UVLO, 1 V akım sınırı, %50 / %100 görev oranı | Her darbe |
| **TL494** | Gerilim kipli denetleyici; iki hata yükselteci, ölü zaman, tek ya da itme-çekme çıkış | Her darbe |

- **Değişken adımlı çözücü:** bu parçalar bir sonraki anahtarlama anını çözücüye bildirir (`nextStep`); adım tam o ana kilitlenir. Böylece görev oranı ve tepe akımı adım boyundan bağımsız hesaplanır. Devre gerçek zamandan yavaş akar (durum çubuğunda *Yavaşlatıldı* ve ms olarak zaman).
- **Ölçü aletleri** ekranda gerçekteki gibi ortalamayı gösterir; darbeleri osiloskop (µs/bölme) ve **Mühendislik analizi → Geçici hal** gösterir. **Zorlanma** analizi diyot akımını ortalama değerle (I_F(AV)) karşılaştırır.
- **Projeler:** LM2575 ile 12 → 5 V, MC34063A ile 5 → −12 V, UC3843 ile 12 → 18 V yükseltici, TL494 ile 24 → 5…15 V ayarlı düşürücü. Hepsinin tam laboratuvar föyü var; föydeki simülasyon değerleri testte yeniden ölçülür (`tests/presets-smps.test.js`).
- **SPICE karşılığı:** dört entegrenin de davranış modeli netlist'e yazılır (`src/export/spice-smps.js`), yani ngspice karşılaştırması bu devrelerde de çalışır. Hazır dört projede ortalama çıkış gerilimi farkı %0,2'nin altında; LM2575 sınırının üstünde yüklenince (1,5 Ω) fark %5,5'e çıkar.
- **Sınır:** transformatörlü (flyback, yarım köprü) kaynak kurulmadı; bobin doyumu, çekirdek kaybı ve hat endüktansı hesaplanmaz.

## Laboratuvar raporu (🧪) ve sınav modu (📝)

Her projenin (352) ve her dersin (199) bir **laboratuvar föyü** var: amaç, güvenlik, kuram, tasarım hesabı, deneyin yapılışı, beklenen sonuçlar (kuram ve simülasyon), sık yapılan hatalar, rapor soruları, örnek cevaplar ve geliştirme önerileri. Föy derslerde **🧪 Föy** sekmesinde, projelerde kartın ayrıntısında açılır. Derslerin **Özet** sekmesinde ayrıca "Nerede kullanılır?", "Daha ileri" ve dersin projeleri bulunur.

**Laboratuvar raporu yaz** düğmesi föyü doldurulabilir bir rapora çevirir:

- Ölçülen değer yazılınca kurama göre bağıl hata hesaplanır; devredeki ölçü aletlerinin değeri tek dokunuşla alınır.
- Açık devreden şema, osiloskop, Canlı Ölçümler, seri grafik ve 3B görüntü eklenir.
- Yazılanlar cihazda saklanır (`devre3b.labs`). Çıktı PDF ya da Word olarak, öğrencinin bilgileriyle alınır.

**Sınav modu** Soru Bankası sekmesindedir. Ders, soru sayısı, zorluk ve süre seçilir:

- Çoktan seçmeli ve tek sayılı hesap soruları kendiliğinden puanlanır (±%3); açık uçlu sorularda öğrenci cevabını çözümle karşılaştırır.
- Sonuçta 100 üzerinden not, ders ders başarı ve yalnız zayıf konulardan yeni sınav seçeneği vardır. Sınav yarıda kalırsa devam edilir, süre işlemeyi sürdürür.
- **Kâğıda bas:** antetli soru kâğıdı, ayrı cevap anahtarı, istenirse soru ve şık sırası farklı A ve B kitapçığı.

Dosyalar: `src/labs/` (föyler; biçim `index.js` başında), `src/ui/lab-report.js`, `src/exam/`, `src/ui/exam-view.js`. `tests/labs*.test.js` her föyün yapısını ve simülasyon sütununu, `tests/exam.test.js` puanlamayı ve kâğıdı denetler.

## Grafik yazdırma (🖨)

Uygulamadaki ölçüm ve analiz grafikleri aynı pencereden yazdırılır: osiloskop, Bode, mantık analizörü, seri çizici, Canlı Ölçümler, Veri laboratuvarı, Mühendislik analizi, robot telemetrisi, drone tasarım/PID/uçuş kaydı grafikleri ve ders, El Kitabı, Soru Bankası şekilleri (şeklin köşesindeki 🖨).

- **Sayfa:** A4, A3, Letter; yatay/dikey; sayfa başına 1, 2, 3, 4 ya da 6 grafik; canlı önizleme.
- **Görünüm:** renkli ya da siyah-beyaz (seriler çizgi biçimiyle ayrılır; ders şekillerindeki eğriler de), çizgi kalınlığı, ızgara.
- **Tablolar:** en küçük, en büyük, tepeden tepeye, ortalama, RMS; istenirse 20 ya da 50 noktalı değer tablosu.
- **Antet:** başlık, hazırlayan, kurum/ders, not. 📌 ile tutulan grafik sonraki baskılara da girer.
- **Çıktı:** yazıcı, PDF, Word, PNG, SVG. Android'de sistemin yazdırma penceresi açılır (`HtmlPrintPlugin.java`).

## Mühendislik analizi (📐 Araçlar → Mühendislik analizi)
Devreyi yalnız çalıştırmak değil, tasarım olarak doğrulamak ve belgelemek için:

- **Çalışma noktası:** düğüm gerilimleri, parça akım/güçleri, transistör bölgesi.
- **AC ve gürültü:** küçük sinyal kazanç/faz, −3 dB köşeleri, bant genişliği; ısıl, atış ve op-amp beyaz gürültüsü (1/f yok).
- **Geçici hal ve FFT:** seçilen süre ve adımla dalga biçimi, RMS, harmonikler, THD.
- **Monte Carlo ve en kötü durum:** toleranslarla dağılım, üretim verimi, Cpk, köşeler ve duyarlılık tablosu.
- **Zorlanma:** güç, gerilim ve akımın anma değerine oranı (yaygın paylarla).
- **Kural denetimi (ERC):** boşta uç, kısa devre, bağlanmamış besleme, eksik dekuplaj, eksik serbest geçiş diyotu.
- **SPICE doğrulama:** Windows uygulamasında, bilgisayarda kurulu ngspice aynı devreyi çözer; farklar yan yana gösterilir. ngspice uygulamayla gelmez.
- **Rapor:** şema, malzeme listesi ve yapılan analizler antetli PDF ya da Word dosyasında. Veriler CSV, MATLAB/Octave ve Python olarak iner.

**Dışa aktarma:** KiCad 7+ projesi (şema + kart), dizgi (pick-and-place) CSV'si, genişletilmiş SPICE netlist'i. PCB düzenleyicide kaydedilmiş kart yoksa KiCad kartı yalnız yerleştirilmiş, yolları çizilmemiş olarak çıkar.

**Sınırlar:** parçalar tipik değerlerle modellenir; kart/kablo parazitleri, EMI ve ayrıntılı ısıl davranış yoktur. SPICE modeli olmayan parçalar (kartlar, modüller) netlist'te açıklama satırı olur ve o devrede ngspice karşılaştırması yapılamaz.

## Tamir Atölyesi (🔧 Tamir)

Sol menüdeki **Tamir** sekmesi, elektronik cihazların bozulma türlerine göre arızanın nasıl bulunup nasıl tamir edileceğini anlatır. 21 arıza türü dört grupta toplanır:

- **Temel yöntem:** sistematik arıza bulma, tamirde güvenlik, tamir aletleri ve ölçüm teknikleri
- **Güç kartı:** atmış sigorta, şişmiş/kurumuş kondansatör, kısa devre MOSFET ve köprü diyot, yanmış direnç, trafo ve bobin sargısı, regülatör
- **Kontrol kartı:** soğuk/çatlak lehim, kopmuş yol ve kalkmış ped, sıvı teması ve korozyon, şarj soketi, röle, buton, entegre (IC) ve ESD
- **Kablo, batarya, motor ve aydınlatma:** aşırı ısınma, kopuk güç kablosu, batarya (ölü hücre, şişme, BMS), motor ve fan, LED aydınlatma

Her arızanın başında bir **3B tamir tezgâhı** vardır. Adım adım (ya da "Oynat" ile kendiliğinden) şunlar canlandırılır: belirti, gözle inceleme, multimetre uçlarının nereye değdiği ve ekranda ne okunduğu, havya, pompa, fitil, sıcak hava, cımbız gibi aletler, bozuk parçanın sökülüp yenisinin takılması, cihazın yeniden çalışması ve gerektiğinde termal kamera görünümü. Kamera her adımda ilgili parçaya yaklaşır; sahne fareyle ya da dokunarak döndürülebilir.

Tezgâhın altında ayrıntılı anlatım vardır: belirtiler, nedenler, hazırlık ve güvenlik, teşhis, tamir, test, önleme ve özet. Anlatımda şemalar, tablolar, çözümlü örnekler, hesap araçları ve cevaplı "kendini sına" soruları bulunur.

Devrede karşılığı olan 14 arızada **🔬 Simülatörde dene** düğmesi, ilgili hazır projeyi arızayı gizleyerek açar; arızayı multimetreyle ölçerek bulmaya çalışırsın.

> Bu bölüm bilgi ve eğitim içindir. Şebekeye bağlı cihazlarda ve lityum bataryalarda çalışmak tehlikelidir; emin olmadığın işi yapma.

## Formül dizgisi

Ders, El Kitabı, Soru Bankası ve formül kartlarındaki formüller düz metin olarak yazılır; `src/ui/formula.js` onları okunaklı matematik düzenine çevirir (ek kütüphane yok):

- `V_rms`, `I_Z(min)` → alt simge; `e^(−t/τ)`, `x^2` → üst simge. Aynı dönüşüm düz yazıdaki `V_T` gibi sembollere ve şekil etiketlerine de uygulanır.
- `1 / (2π · R · C)` → üst üste kesir (sol taraf çarpım zinciri, sağ taraf tek terim; `V / 5 V` gibi belirsiz yazımlara dokunulmaz). `√(LC)` → üstü çizgili kök.
- Tek harfli değişkenler ve kısa çarpımlar (`RC`, `kT`) italik; sayılar, birimler (`5 V`), kelimeler ve `sin`, `ln` gibi fonksiyonlar dik.
- Satırlar alt alta, geniş boşlukla ayrılmış eşitlikler ayrı sütunlar; `Göz 1:` gibi etiketler renkli kutucuk, `(not)` açıklamaları soluk yazı.
- `I: akım (A) · Q: yük (C)` biçimindeki açıklamalar sembol–anlam tablosu olarak gösterilir.
- `tests/formula.test.js` bütün formüllerde (≈ 840) hiçbir karakterin kaybolmadığını denetler.

## Soru Bankası (📝 Soru Bankası)

Sol menüdeki **Soru Bankası** sekmesi, derslerle aynı sırada ilerleyen çözümlü bir soru kitabıdır.

- **32 seviye, 199 ders, 2360 soru:** her ders bir bölüm; önce kısa bir **Konu özeti** (kavramlar, formüller, sık yapılan hatalar), ardından kolaydan zora numaralı sorular.
- **Soru türleri:** kavram, hesap, yorum, tasarım, türetme, devre ve kod. Soruların 1108'i açık uçlu (yorum, tasarım, türetme, kavram).
- Her soruda verilenler, isteğe bağlı ipucu ve **adım adım çözüm** var; çözüm ve ipucu kapalı gelir, önce kendin çözersin. **Çözdüm** işareti cihazda saklanır.
- Kitap içinde arama (Türkçe karakter yazmadan da bulur), zorluk ve tür süzgeci, "yalnız çözmediklerim" seçeneği.
- Her seviye, çözümleri açık biçimde **PDF** olarak indirilebilir (içerik paketi).
- **Doğruluk:** sorulardaki sayılar kodla hesaplanır; hesap sorularının 1488'i cevabı ikinci bir yoldan yeniden hesaplayıp karşılaştıran bir denetim taşır (`tests/qbank.test.js`).

## Elektrikçinin El Kitabı (📘 El Kitabı)

Sol menüdeki **El Kitabı** sekmesi, sahada elektrik işlerini anlatan bir başvuru kitabıdır: uygulamada ne yapılır, nasıl yapılır, nelere dikkat edilir.

- **17 bölüm, 153 kısım, yaklaşık 93 bin kelime:** iş güvenliği ve ilk yardım; el aletleri ve ölçü aletleri; sahada temel elektrik; kablolar ve kesit seçimi; sigortalar, kaçak akım ve aşırı gerilim koruması; topraklama ve eşpotansiyel; konut iç tesisatı (projeden teslime); anahtar, priz ve aydınlatma bağlantıları; dağıtım panosu; üç faz, motorlar ve kumanda; aydınlatma; ölçüm, test ve devreye alma; arıza bulma; özel yerler (banyo, dış mekân, güneş enerjisi, elektrikli araç şarjı, jeneratör/UPS); zayıf akım; mevzuat ve iş yönetimi; hızlı başvuru tabloları.
- **94 şekil:** renkli iletkenli bağlantı şemaları (faz kahverengi, nötr mavi, toprak yeşil-sarı), kumanda devreleri, akış şemaları ve grafikler.
- **149 tablo, 86 çözümlü örnek, 19 canlı hesap aracı:** kesit, gerilim düşümü, güç-akım, motor akımı, kompanzasyon, topraklama direnci, lümen yöntemi, nötr kopması.
- Her bölümün sonunda özet ve cevaplı "kendini sına" soruları var.
- Tüm kitapta arama yapılabilir (Türkçe karakterlerle ya da onlarsız). Bölümler açılınca yüklenir; açılış süresini etkilemez.

Kitap bilgi ve eğitim içindir. Yasal ayrıntılarda madde numarası verilmez; uygulamada yürürlükteki yönetmelik ve standartlar esas alınır, şebekeye bağlı işleri yetkili kişiler yapar.

## Mühendislik şeması (📐 Şema)

2B şema görünümü baştan yazıldı. Artık parçaların 3B'deki yerinin izdüşümü değil, ağ listesinden otomatik çizilen, el çizimi gibi okunan bir devre şeması:

- **Standart semboller:** IEC 60617 (varsayılan) ya da ANSI/IEEE 315; şema çubuğundaki **IEC | ANSI** ile değişir. Direnç, kondansatör, bobin, diyot/LED/zener, transistör (NPN/PNP, Darlington, MOSFET, JFET, fototransistör), tristör/triyak, röle, trafo, köprü, optokuplör, anahtarlar, ölçü aletleri ve kaynaklar.
- **Çok birimli entegreler:** LM358/TL074 gibi op-amplar birim birim (U1A, U1B) ve ayrı besleme birimiyle (U1C); 74HC kapıları IEC (&, ≥1, =1, 1) ya da ANSI biçimleriyle çizilir. Uç numaraları gerçek kılıf numarasıdır (74HC595: 14 SER, 11 SRCLK…).
- **Otomatik yerleşim ve yönlendirme:** parçalar bağlantılarına göre gruplanır; kablolar yalnız yatay/dikey çizilir, iki ağ yalnız dik açıyla kesişir, üç ve daha çok kolun birleştiği yere bağlantı noktası konur. Bağlanmayan entegre uçları × ile işaretlenir.
- **Güç sembolleri ve ağ etiketleri:** GND ve besleme hatları (+5V, +9V…) toprak/besleme sembolüyle gösterilir. Mikrodenetleyici kartının uzak bağlantıları, dolambaçlı kablo yerine iki uçta aynı adlı ağ etiketiyle (D2, A0, SDA…) gösterilir. Kart uçları karşıdaki parçanın sırasına göre dizilir, böylece kablolar birbirini kesmez.
- **Yazılar çakışmaz:** referans (R1, U2) ve değer (220 Ω, 74HC595) her parça için boş bir yere konur; hiçbir yazı sembolün, kablonun ya da başka bir yazının üstüne binmez.
- **Çizim çerçevesi ve antet:** A4–A1 sayfa boyu içeriğe göre seçilir. Çerçevede bölge işaretleri (1, 2… / A, B…) ve sağ altta antet vardır: başlık, çizim no, tarih, revizyon, sayfa, çizen, sembol standardı, parça/ağ sayısı. Devredeki notlar *NOTLAR* bölümüne yazılır.
- **Canlı gerilimler:** **⚡ Gerilimler** açıkken her düğümün gerilimi şemada yazar ve simülasyonla güncellenir.
- **Gezinme:** fare tekerleği ya da iki parmakla yakınlaştır, sürükleyerek kaydır, çift tıkla ya da **⤢ Sığdır**. Bir kabloya tıklayınca o ağın tamamı vurgulanır; üstüne gelince ağın adı, gerilimi ve bağlı uçları görünür. Parçaya tıklamak onu seçer.
- **Dışa aktarma:** SVG ve PDF, gerçek ölçekte (1 ızgara = 2,54 mm) çerçeveli ve antetli sayfa olarak kaydedilir.

## Her derse bir proje (86 yeni proje)

Önceden 199 dersin 86'sına bağlı bir proje yoktu. Bu derslerin her biri için konuyu gerçek bir uygulamada kullanan bağımsız bir proje eklendi (`src/presets-p7a.js` … `p7f.js`); artık her dersin en az bir projesi var ve proje sayısı 348. Seviye 14 ve üstü derslerin projeleri üniversite gruplarında, laboratuvar föyüyle birlikte. Her projenin kendi davranış testi `tests/presets-p7*.test.js` dosyalarında.

## 110 yeni proje (her proje grubuna 5)

Proje sayısı 152'den 262'ye çıktı. 22 grubun her birine 5 proje eklendi: başlangıç devreleri (gerilim bölücü, merdiven otomatiği, sigorta ve kısa devre), ölçüm deneyleri (pilin iç direnci, RMS, yarım dalga), Arduino / Raspberry Pi / ESP32 / Pico uygulamaları, entegre ve analog devreler, güç dönüştürücüler, lehim kartları (arızalı 555 kartı dahil), yeni modüllerle projeler (BME280, MAX30102, A4988 + NEMA17, DFPlayer, LoRa, RS-485, MQTT), pano devreleri (kontaktörle yol verme, kaçak akım rölesi testi), robot dünyasındaki boş pistler için robotlar (sekiz, kesikli çizgi, rampa, renkli işaretler) ve föylü 15 üniversite projesi. Her proje için ayrı bir davranış testi vardır.

## 95 yeni parça: sensörler, ekranlar, motor sürücüler, haberleşme ve pano (r5)

Parça kütüphanesi 225 türden 320 türe çıktı. Her yeni parçada elektriksel model, gerçek kılıf ölçülerinde 3B model, dört sekmeli teknik bilgi kartı, fiyat ve İngilizce ad var.

- **Pasif ve ayrık (15):** varikap, seramik rezonatör, toroid bobin, trimer kondansatör, X2 kondansatör, kalkış akımı NTC'si, termal sigorta, ortak mod bobini, gaz deşarj tüpü, IGBT, 2N3055 (TO-3), TIP125, 4N35 optokuplör, UJT, PUT.
- **Entegreler (17):** 74HC161, 74HC164, 74HC245, 74HC125, 74HC574, CD4060, CD4026, CD4013, LM311, NE5532, CA3140, INA128, TDA2030, LM334, LM385, ULN2803, IR2110.
- **Sensör modülleri (16):** BME280, SHT31, AHT20, BMP180, MAX30102, MPU9250, AS5600, APDS9960, GP2Y1010 toz, MQ-3 alkol, JSN-SR04T su geçirmez ultrasonik, SEN0189 bulanıklık, PH-4502C pH, ZMPT101B AC gerilim, SCT-013 akım kıskacı, CCS811.
- **Ekran, motor ve ses (14):** ST7735 ve ILI9341 TFT, Nokia 5110, SH1106 OLED, 8×8 matris, FS90R sürekli servo, enkoderli N20 motor, NEMA17, A4988, DRV8825, BTS7960, DRV8833, L9110S, DFPlayer Mini.
- **Güç ve haberleşme (17):** XL6009, XL4015, MP1584, BMS, MB102 breadboard güç modülü, CN3791 güneş şarjı, panel voltmetre, USB-TTL, MAX485, HC-12, SX1278 LoRa, ESP-01, SIM800L, seviye dönüştürücü, TCA9548A, PCF8574, MCP2515 CAN.
- **Elektromekanik ve pano (16):** otomatik sigorta (B/C eğrisi), kaçak akım rölesi, kontaktör, termik röle, zaman rölesi, KSD301 termostat, dimmer, E27 ampul, neon lamba, reed röle, mandallı röle, 4'lü röle kartı, acil stop, şamandıra anahtarı, XT60 ve JST-XH konnektörler.
- **Arduino kütüphaneleri:** Adafruit BME280/SHT31/AHTX0/BMP085/APDS9960/CCS811, MAX30105, MPU9250, AS5600, NewPing, Adafruit GFX ekranları (ST7735, ILI9341, PCD8544, SH1106), AccelStepper, DFRobotDFPlayerMini, PCF8574, LoRa, MCP_CAN, TCA9548A simülatörde çalışır; I2C tarayıcısı yeni modülleri görür.

## 36 yeni parça ve ayrıntılı teknik bilgi kartları

- **Pasif ve ayrık:** trimpot, PTC sıcaklık sensörü (KTY81-110), film kondansatör, akım şöntü, JFET (2N5457), DIAC, çift renkli LED, yanıp sönen LED, katı hâl rölesi (SSR), mekanik klavye anahtarı, döner anahtar, yarıklı optik sensör.
- **Entegreler:** 74HC138, 74HC165, 74HC4051, CD4066, CD4511, CD4040, ULN2003, NE556, LM7905, ICL7660, MOC3021, TL074.
- **Modüller:** DS18B20, MAX6675, INA219, ADS1115, MCP4725, VL53L0X, MT3608, TB6612FNG, RCWL-0516, YF-S201, nabız sensörü, MLX90614. Arduino kütüphaneleri (OneWire/DallasTemperature, Adafruit_INA219, Adafruit_ADS1X15 vb.) simülatörde çalışır; `shiftIn()` eklendi.
- **Teknik bilgi kartı** artık dört sekmeli: *Genel* (tanıtım, pin şeması), *Teknik* (mutlak en yüksek değerler, elektriksel karakteristik tablosu, kılıf ölçüleri), *Uygulama* (formüller, çözümlü örnek, Arduino/MicroPython kod örneği) ve *Test ve sorunlar* (multimetreyle sağlamlık testi, sorun giderme, eşdeğer parçalar, simülatörün neyi modellediği). 224 parçanın tamamında var; kart içeriği ayrı bir dosyada tutulur ve kart ilk açıldığında yüklenir.
- **Düzeltmeler:** ayrı GND sembolleri artık aynı düğüm; 74HC14 ve CD4093 girişlerinde Schmitt histerezisi; L293D 3,3 V mantığı tanıyor; röle modülü besleme yokken kontak kapatmıyor; trafo pin açıklamaları ve birçok kart metni düzeltildi.

## Google hesabı ve Drive eşitleme

Proje menüsündeki **Google Drive…** ile Google hesabı bağlanır; devreler Drive'daki **Arcyra** klasörüne `.devre` dosyası olarak kaydedilir ve aynı hesapla giriş yapılan başka bir cihazda (Windows, Android, tarayıcı) açılabilir.

- **İzin:** yalnız `drive.file`, yani Arcyra'nın kendi oluşturduğu dosyalar görülür; Drive'daki diğer dosyalara erişilmez.
- **Otomatik eşitleme:** Drive'dan açılan ya da Drive'a kaydedilen devre, değiştikçe 20 saniyede bir güncellenir (paneldeki anahtarla kapatılabilir). Proje düğmesindeki küçük bulut rozeti durumu gösterir.
- **Çakışma:** dosya başka bir cihazda değiştiyse üzerine yazılmaz; *Drive'daki sürümü aç*, *benimkini yaz* ya da *ayrı kopya kaydet* seçilir.
- **Giriş yöntemi:** Windows'ta sistem tarayıcısı açılır (PKCE, yerel dönüş adresi); oturum anahtarı Windows'un şifreli deposunda (`safeStorage`) tutulur. Android'de ekranda bir **cihaz kodu** gösterilir, kod `google.com/device` adresine girilir (uygulama imzası hazır olunca yerel Google girişine geçilebilir). Tarayıcı sürümünde Google'ın açılır penceresi kullanılır, anahtar yalnız bellekte tutulur.

### Kurulum (bir kez)

Google girişi için Google Cloud'dan ücretsiz bir **istemci kimliği** gerekir; bunu yalnız Google hesabının sahibi oluşturabilir. Aynı adımlar uygulamada **Google Drive…** penceresinde bağlantılarıyla gösterilir.

1. [Google Cloud Console](https://console.cloud.google.com/)'da bir proje oluştur, [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) sayfasında **Enable**'a bas.
2. [Google Auth Platform](https://console.cloud.google.com/auth/overview) sayfasında uygulama adını (**Arcyra**) ve e-postanı yaz, kitle olarak **External** seç. **Audience → Test users** listesine kendi Gmail adresini ekle.
3. [Clients](https://console.cloud.google.com/auth/clients) → **Create client**. Aynı projede her sürüm için ayrı istemci gerekir:
   - *Desktop app* → Windows sürümü
   - *TVs and Limited Input devices* → Android sürümü
   - *Web application* (isteğe bağlı) → tarayıcı sürümü; *Authorized JavaScript origins* alanına sitenin adresini ekle

   Çıkan pencerede **Download JSON** ile dosyayı indir; gizli anahtar sonradan bir daha gösterilmez.
4. Kimliği uygulamaya ver (biri yeter):
   - **Uygulamadan:** Google Drive… → **Kimlik dosyasını seç (.json)**. Yeniden derleme gerekmez; kimlik yalnız o cihazda saklanır (Windows'ta şifreli).
   - **Derlemeye göm (herkes için):** GitHub'da **Settings → Secrets and variables → Actions**
     - *Variables:* `GOOGLE_DESKTOP_CLIENT_ID`, `GOOGLE_TV_CLIENT_ID`
     - *Secrets:* `GOOGLE_DESKTOP_CLIENT_SECRET`, `GOOGLE_TV_CLIENT_SECRET`

     Derleme sayfasındaki "Google girişi" notu kimliklerin tanımlı olup olmadığını yazar (değerleri göstermez).
   - **Yerel derleme:** proje kökünde `.env.local` (depoya girmez):
     ```
     VITE_GOOGLE_WEB_CLIENT_ID=...
     VITE_GOOGLE_DESKTOP_CLIENT_ID=...
     VITE_GOOGLE_DESKTOP_CLIENT_SECRET=...
     VITE_GOOGLE_TV_CLIENT_ID=...
     VITE_GOOGLE_TV_CLIENT_SECRET=...
     ```

*Testing* durumunda yalnız listedeki test kullanıcıları girebilir ve oturum 7 günde bir yenilenir. Program herkese açılırken **Audience → Publish app** ile bu sınır kalkar (`drive.file` hassas kapsam sayılmaz).

Kurulu uygulamalara gömülen istemci "secret"ı Google'ın belgelerine göre gizli sayılmaz; asıl koruma PKCE ve kullanıcının onayıdır. Kimlik yoksa panel kurulum adımlarını gösterir, uygulamanın geri kalanı etkilenmez.

## Robot dünyası 2.0 ve Drone atölyesi (v1.20.0)

### 🎨 Gerçekçi malzemeler (robot ve drone pencereleri)

- **Prosedürel yüzeyler:** Yüzeyler kod içinde üretilen dokularla kaplanır, dışarıdan dosya ya da bağımlılık gelmez.
  - Dokular: karbon fiber örgü, fırçalanmış ve eloksal metal, ok desenli lastik, ahşap ve parke, kumaş, vinil, beton, toprak, çim, pencereli bina cephesi, delikli motor çanı.
  - Her doku renk, pürüz ve normal haritası olarak döşenebilir biçimde üretilir; büyük ve küçük kutularda aynı yoğunlukta durur.
- **Mekânlar:**
  - Robotlar bir robotik atölyesinde yarışır. Pist matı beton zemine serilidir ve çevresinde sarı-siyah güvenlik şeridi vardır.
  - Atölyede pencerelerden gün ışığı ve tavan ışık panelleri vardır. Tezgâhlarda osiloskop, havya istasyonu, dizüstü ve 3B yazıcı durur; ayrıca alet panosu, çelik raf, beyaz tahta ve tabure bulunur.
  - Robot süpürge kendi ev odasında çalışır; robot kol bir tezgâhın üstündedir.
  - Drone tasarımı açık havada, uçuş sahasındaki katlanır masada yapılır. Uçuş alanında kalkış pistinin köşelerinde trafik konileri durur.
  - Atölyenin statik parçaları malzemeye göre tek ağda birleştirilir. Pil tasarrufu kipinde yalnız zemin, duvarlar ve pencere ışığı kalır.
- **Takip kamerası:**
  - Robot pozu iki simülasyon adımı arasında ara değerle her karede çizilir.
  - Kamera robotun yönünü ve konumunu kritik sönümlü yayla izler. Çizgi izleyen robot yalpalasa da görüntü kaymaz.
  - Varsayılan çekim alçaktır (robotun 45 cm arkası, 22 cm yükseklik), robot kadrajı doldurur.
  - Yüksek kipte arka plan hafif flu olur (alan derinliği).
- **Robot araba (gerçek ölçü ve renk):**
  - 3 mm şeffaf akrilik şase;
  - 65×26 mm dişli lastikler ve sarı ABS jant;
  - mat sarı dişli kutulu TT motorlar;
  - baskı devreli Arduino Uno ve L298N (yollar, pedler, entegre, serigrafi);
  - kanatlı alüminyum soğutucu ve 18650 hücreler;
  - Ø1.6 mm Dupont kablolar;
  - TCRT5000 çizgi sensörü modülü.
  - Sensör ışınları görünür ama sahneyi kaplamaz.
- **Robot sahneleri:**
  - Pist zemini türüne göre vinil baskı, kontrplak ya da parke; robot süpürge odasında kumaş kanepe, ahşap dolap ve cam masa.
  - Sumo ringi kauçuk kaplıdır. Rakip mini sumo siyah eloksal alüminyum gövdelidir. Robot kolda alüminyum braket ve siyah MG996R servolar vardır.
  - Arabalar gerçek tonlarda cilalı boyalı.
- **Drone:**
  - vernikli karbon gövde ve kollar;
  - soğutma delikli, koyu titanyum motor çanı;
  - gerçek profilli, yarı saydam polikarbonat pervaneler (önde turuncu, arkada füme);
  - etiketli LiPo;
  - uçuş kartı ve güç kartı dokuları.
- **Uçuş alanı:** gök ve ufuk pusu, büyük lekeli çim (doku tekrarı görünmez), toprak yol, beton pistler, cepheli binalar.
- **Son işleme (yalnız Yüksek):**
  - 4× MSAA kenar yumuşatma;
  - ortam gölgelendirmesi (GTAO): köşe, tekerlek altı ve parça birleşimlerinde temas gölgesi;
  - yalnız parlak kaynaklarda (LED, ikaz lambası, ampul) ışıma;
  - robot takip çekiminde alan derinliği (odak robotta);
  - hafif vinyet ve renk dengesi.
  - Kare bütçesi koruması: kareler 42 ms'yi aşarsa sırayla alan derinliği, ortam gölgelendirmesi ve ışıma kendiliğinden kapanır.
- **Yıpranma ve yakın çekim:**
  - Yüksek kipte 512 px dokular;
  - metalde ince çizikler, akrilik ve cilada parmak izi, zeminde toz;
  - fırçalanmış metalde yönlü (anizotropik) parlama;
  - baskı devrelerde yol ve via kabartısı.
- **Model detayları** (Yüksek ve Dengeli):
  - Robot araba: pirinç ara direkler ve vidalar, Uno pin başlıkları, DC jak, kristal, klemens vidaları, Dupont konnektörleri, lastik yanağı yazısı, sonar tel örgüsü.
  - Drone: bakır stator sargıları, pervane somunu, kol LED'leri, XT60 ve güç kabloları, pil kayışı, VTX anteni, ESC kartı, TPU kamera yuvası.
  - Uçuş alanı: üç ağaç türü (çam, yapraklı, kavak; kabuk dokulu), çatı korkuluğu ve klima ünitesi, çim öbekleri (yalnız Yüksek).
- **Kaliteye göre kademeli:** Ayarlar → Görüntü kalitesi seçimini izler.
  - **Yüksek:** son işleme, ortam yansıması, pürüz ve normal haritaları, 2048 yumuşak gölge.
  - **Dengeli:** renk dokuları ve gölge; telefon için hafif.
  - **Pil tasarrufu:** düz malzemeler, eski görünümden de hızlı.

### 🤖 Robot dünyası 2.0
- **Gerçekçi fizik:** DC motor modeli (τ = Kt·(V − Ke·ω)/R, 1:48 dişli, ölü bölge), kütle ve dönme ataleti, lastik kayması (boyuna/yanal μ), kaygan zemin ve rampalar, çarpışmada sekme; motor akımı devreye geri yansır, pil boşaldıkça robot yavaşlar. Dönen tekerlekler, sensör ışınları, iz çizgisi, kıvılcım; HUD’da hız, motor akımları, pil.
- **Yeni sensörler:** tekerlek enkoderi (20 delik, kesmeyle sayılır), 5’li analog çizgi dizisi, Sharp GP2Y0A21 IR mesafe, TCS34725 renk sensörü (`Adafruit_TCS34725`), tampon anahtarı, servo üstünde tarayan sonar.
- **Yeni robot türleri:** 4 servolu **robot kol** (ileri/ters kinematik, küp al-bırak), **mini sumo** (rakip yapay zekâ, itişme fiziği, 3 raunt), **denge robotu** (ters sarkaç + MPU6050 + PID), **Bluetooth kumandalı araba**; ayrıca PID çizgi izleyen, enkoderle 1 m + 90° ve tarayan radarlı projeler.
- **Çizgi labirenti:** 50 cm ızgarada T/+ kavşaklar, köşeler ve çıkmaz yollar; *Çizgi labirenti çözen robot (sol el kuralı)* projesi 5’li diziyle kavşağı tanır (sol > düz > sağ, çıkmazda geri dön) ve yeni tasarım göreviyle puanlanır.
- **İki turlu çizgi labirenti:** yeni *Çizgi labirenti: iki tur* pistinde bitiş siyah bir disktir; robot 1. turda durunca başa taşınır. *Çizgi labirenti: öğren ve kısa yoldan git* projesi 1. turda kararlarını (L/S/R/B) kaydedip açı toplamıyla sadeleştirir (ör. `LBR → B`), 2. turda çıkmazlara girmeden gider (33 s → 16,5 s). HUD iki tur süresini gösterir; yeni tasarım görevi 2. tur süresini puanlar.
- **Robot kol: renk ayıklama bandı:** yeni *Renk ayıklama bandı* sahnesinde besleme noktasına sırayla 6 küp gelir; altındaki TCS34725 renk sensörü küpün rengini okur. *Robot kol: renk sensörüyle ayıklama* projesi ters kinematikle her küpü kırmızı / yeşil / mavi kutusuna koyar (~21 s); HUD yanlış kutudaki küpleri sayar, yeni tasarım görevi doğruluk ve süreyi puanlar.
- **Robot kol: kule yapma:** yeni *Kule yapma* sahnesinde üç küp, (6, 12) noktasına alttan kırmızı–yeşil–mavi sırasıyla istiflenir; fizik küpleri birbirinin üstünde tutar, HUD doğru katları ve yanlış küpleri sayar. *Robot kol: üç küplük kule* projesi (~7 s) ve yeni tasarım görevi.
- **Çizgide engel:** yeni *Çizgide engel* pistinde oval çizginin üstünde 14 × 14 cm’lik bir kutu var. *Çizgide engel: dolaş ve çizgiye dön* projesi çizgiyi izlerken HC-SR04 ile kutuyu görür, dikdörtgen bir yolla etrafından dolaşır, çizgiyi bulup yeniden hizalanır (~21 s’de çarpmadan tur). Tur sayacı artık kısa bir dolaşmadan dönünce aradaki yolu da sayar; yeni tasarım görevi.
- **🏢 Çatı takibi:** yeni drone görevinde kuzeye uzanan dört basamaklı bina (2, 7, 3, 8 m) var; drone Y = 6…38 boyunca altındaki yüzeye 1,5–4,5 m uzaklıkta kalmalı (yol 0,5 m’lik hücrelerde ölçülür) ve (0, 44) pistine inmeli. Alt lidar (`mesafe()`) artık binaların çatılarını da görür; uçuş kartı lidarı yalnız barometreyle tutarlıyken (±1 m) irtifa düzeltmesinde kullanır, böylece çatıya gelince “alçaldım” sanıp tırmanmaz. Örnek kod yüzeyi irtifa − lidar ile bulur, duvarı ön sensörle görüp önce tırmanır ve “önce yükseklik, sonra ilerleme” kuralıyla 5 hazır tasarımın hepsinde ★★★ alır. Ders 21.13, yeni tasarım görevi ve sözlükte *yerden yükseklik (AGL)*.
- **🎯 Hız denetimi (enkoder + PI):** Yeni *Tepede sabit hız* pistinde düz bir şeritte ~9,5°’lik rampa var (çıkış, düz tepe, iniş); ölçüm bölgesinde hızın 30 cm/s’ten sapmasının karekök ortalaması (RMS) ölçülür ve HUD’da gösterilir. *Tepede sabit hız: enkoder + PI hız denetimi* projesi iki tekerin hızını enkoderden 100 ms’de ölçer, süzer ve her teker için ayrı PI (taban PWM + KP·e + KI·∫e, integral sınırlı) ile ~4,9 cm/s RMS’le tutar; sabit PWM (KP = KI = 0) ile robot yokuşta durur. Ders 20.16, yeni tasarım görevi ve sözlükte *açık / kapalı çevrim denetim*.
- **🪂 Rüzgârda hava ikmali (drone):** Yeni görevde ilaç kutusu paraşütle ağaçlarla çevrili (0, 30) hedefine bırakılır; hedefin çevresinde 12 m’nin altına inmek yasak. Paket artık gerçekten düşer: ~4 m/s iniş hızına ve rüzgâr hızına yetişerek sürüklenir (3B’de turuncu paraşütlü kutu), iniş noktası puanlanır. Yeni anemometre API’si `ruzgarX()`/`ruzgarY()` (windX/windY) anlık, türbülanslı rüzgârı verir. Örnek kod rüzgârı 4 s ortalar, düşüş süresini irtifa/4 ile hesaplar ve bırakma noktasını rüzgâra karşı kaydırır: paket hedefe ~1 m’ye iner; tam hedefin üstünden bırakmak ~13 m ıskalar. Ders 21.14 ve yeni drone görevi.
- **🧹 Robot süpürge (alan kapsama):** Yeni *Robot süpürge: oda* pistinde kanepe, dolap, saksı ve altından geçilebilen bacaklı bir masa var; zemin 5 cm’lik hücrelere bölünür ve robotun gövdesinin altından geçtiği hücreler süpürülmüş sayılır (3B’de toz katmanı silinir, HUD’da süpürülen %). *Robot süpürge: tamponla çarp-dön ve spiral* projesi iki mikro anahtar tamponla çarpınca 180°’den farklı, biraz rastgele bir açıyla döner, başta ve arada spiral atar, köşede daha çok döner: 90 saniyede odanın ~%66’sını süpürür; her çarpmada 180° dönen sürüm aynı şeritte kalıp ~%26’da kalır. Ders 20.15, yeni tasarım görevi ve sözlükte *alan kapsama*.
- **💡 Işığa giden robot (Braitenberg aracı):** Robot dünyası artık devredeki **LDR**’leri tanır (etiket sırasıyla sol, sağ göz): önde ±30° dışa bakan gözlerin aydınlığı yanan lambaya uzaklığın karesiyle ve bakış açısıyla değişir, LDR’nin direnci buna göre ayarlanır. Yeni *Işığa git* pistinde üç lamba sırayla yanar; robot yanan lambaya varınca o söner, sıradaki yanar (3B’de parlayan ampul ve yerde ışık halkası, HUD’da iki gözün lüksü). *Işığa giden robot: iki LDR ile Braitenberg aracı* projesi çapraz bağlıdır ve üç lambaya ~11 s’de ulaşır; tek işaret değişikliğiyle düz bağlanınca ışıktan kaçar. Ders 20.14, yeni tasarım görevi ve sözlükte *Braitenberg aracı*.
- **🧭 Jiroskop (MPU6050 Z ekseni):** MPU6050 kütüphanesinde `getGyroZ()` artık robotun gövde dönüş hızını (°/s, sola dönüş +) verir, `getAngleZ()` de gerçek MPU6050_light gibi `update()` içinde bunun integralini alır. Yeni *Kaygan zeminde kare* pistinde zemin μ 0,3: yerinde dönerken tekerlekler kayar. *Jiroskopla kare: kaygan zeminde yön tutma* projesi yolu enkoderden, yönü jiroskoptan alır ve 100 cm’lik kareyi başlangıca ~0,3 cm hatayla kapatır; `JIRO = false` ile yalnız enkoder kullanılınca her dönüşte ~10° hata birikir ve köşeler ıskalanır. Ders 20.13, yeni tasarım görevi ve sözlükte *jiroskop*.
- **🗼 Kule denetimi:** yeni drone görevinde (10, 15)’te kırmızı-beyaz kafes bir iletişim kulesi (20 m, çanak antenler, ikaz lambası) var. Kule dört yandan (doğu, kuzey, batı, güney) ve iki yükseklikten (6 m, 14 m) fotoğraflanmalı: 5–9 m uzaktan, yanın ortasından ve kamera kuleye dönükken. Yeni `bak(x, y)` komutu (İngilizce `lookAt`) drone’u yerinde döndürüp burnunu bir noktaya çevirir; fotoğraflar artık kamera yönünü de kaydeder. Örnek kod kutupsal koordinatla (x = TX + R·cos a) noktaları üretir ve 5 hazır tasarımın hepsiyle 8/8 fotoğrafla ★★★ alır; bak() olmadan 0/8. Ders 21.12, yeni tasarım görevi ve sözlükte *kutupsal koordinat* ile *yaw*.
- **Paralel park:** yeni *Paralel park* pistinde kaldırım boyunca üç araç ve aralarında 30 cm (dar) ile 50 cm (uygun) iki boşluk var; hedef park yeri yeşil çerçeveyle çizilir. *Paralel park: yan sonarla boşluk ölçme* projesi sağ yan HC-SR04 ile boşlukları yakalar, enkoder odometrisiyle uzunluklarını ölçer (sonar konisi boşluğu ~16 cm kısa gösterir: 50 cm → ~34 cm), dar olanı geçer, uygun boşluğun ortasına geri gelip yerinde dönerek girer ve kaldırıma paralel durur (~8 s, açı hatası ~2,5°). HUD park durumunu ve açıyı gösterir. Ders 20.12 ve yeni tasarım görevinde eşik gerçek ölçüye göre konmuştur: robot hiçbir boşluğu yeterli bulmaz.
- **Odometri:** yeni *Odometri: üç nokta ve eve dönüş* pistinde çizgi ya da duvar yok; yerde yalnız A, B, C halkaları var. *Odometri: enkoderle üç nokta ve eve dönüş* projesi iki tekerlek enkoderinin iki kenarını da sayar (CHANGE, turda 40), her ölçümde konumu (x, y, θ) yay ortası yönüyle günceller, hedefe döner ve yol boyunca yön hatasını düzeltir; üç noktadan geçip başlangıca ~5 cm hatayla döner (~9 s). HUD durunca başlangıca uzaklığı gösterir. Yeni tasarım görevinde başlangıç kodu RISING ile sayıyor ama adımı 40 kenara göre hesaplıyor: robot her yolu iki kat gider.
- **Konvoy (lider robot):** yeni *Konvoy* pistinde mavi bir lider robot çizgide hızlanıp yavaşlıyor ve ara ara duruyor (fren lambaları yanar). *Konvoy: lideri 30 cm arayla takip (PID)* projesi önündeki HC-SR04 ile aralığı ölçer, hızı PID ile ayarlar (aralık hatası ~7 cm, en yakın ~17 cm, çarpma yok); HUD lider hızını, aralığı ve hatayı gösterir. Yeni tasarım görevinde başlangıç kodu yalnız P kullanır: sabit hızda geride kalır, frende lidere çarpar.
- **Virajlı koridor:** yeni *Virajlı koridor* pistinde 50 cm genişliğinde sağa ve sola kıvrılan duvarlar (90° ve 120° virajlar) var; HUD koridorun ortasından sapmayı (karesel ortalama ve en büyük) gösterir. *Koridor ortası: iki yan sonarla PD* projesi sağ ve sol HC-SR04 farkını (hata = sağ − sol) PD ile sıfırlar, önde duvar yakınsa yavaşlar (~11 s, ortalama sapma ~6 cm). Yeni tasarım görevinde başlangıç kodu kötü kazançlarla (KP = 5, KD = 0) duvara çarpar; kazançları ayarlamak gerekir.
- **🗺 Sonar haritası (doluluk ızgarası):** robot penceresinde *Harita (sonar)* açılınca her ultrason ölçümü 5 cm’lik bir ızgaraya işlenir: ışın boyunca hücreler boş (mavi), uçtaki hücre engel (kırmızı) olarak log-olasılıkla güncellenir. HUD keşfedilen alanı, engel hücrelerini ve isabeti (engel hücrelerinin gerçek duvara yakınlığı) gösterir; geniş sonar konisinin yarattığı belirsizlik haritada görülür. Tarayan radarlı robot engel parkurunda 30 s’de alanın ~%30’unu haritalar.
- **📈 Telemetri:** robot penceresinde son 10 saniyenin sol/sağ motor gerilimi, hızı ve ana sensörü (çizgi konumu, eğim, mesafe) canlı grafik olarak çizilir; sensör salınımının genliği ve frekansı PID ayarını kolaylaştırır, CSV olarak indirilebilir.
- **Pist editörü ve yarışlar:** çizgi/duvar/engel/renk bölgesi/rampa/kontrol noktası/hedef araçları, kendi pistlerim (JSON dışa/içe aktarma), tur zamanı, hayalet tur, pist başına ilk 10 skor tablosu.

### 🛩 Drone atölyesi (Araçlar → 🛩 Drone atölyesi, komut paleti)
- **Tasarla:** gövde (tiny whoop’tan heksa kargoya), motor (KV, Rm, I0), pervane, ESC, LiPo/Li-ion pil, uçuş kartı ve ekler; motor–pervane–pil denge noktası çözülür. Kalkış ağırlığı, itki/ağırlık, askı gazı, akım, verim (g/W), uçuş süresi (askıda / agresif), en yüksek hız, pil C yükü, uç hızı (Mach), ısınma, fiyat; gaz–itki/akım/verim grafikleri, uyarılar ve döner 3B önizleme. 5 hazır tasarım.
- **Uç:** 6 serbestlik dereceli fizik (motor gecikmesi, pil sarkması, yer etkisi, rüzgâr ve hamle, çarpışma), gürültülü IMU/barometre/GPS. Akro, açı, irtifa tut, konum tut, otomatik kalkış/iniş, eve dönüş, failsafe. Klavye (Mode 2), dokunmatik iki sanal çubuk, gamepad; takip/FPV/üstten/serbest kamera, yapay ufuk, motor çubukları.
- **PID ayarı:** eksen başına P/I/D/FF, profiller; açı adımı, oran darbesi, yaw ve irtifa manevraları; setpoint–jiroskop, PID terimleri ve motor grafikleri (imleçli), yükselme/aşım/oturma/salınım metrikleri, öneriler, CSV kara kutu.
- **Görev (kod):** Arduino benzeri C ile otonom uçuş — `kalkis`, `git`, `ileri`, `don`, `bekle`, `in`, `eveDon`, `yukBirak`, `irtifa`, `pil`… (İngilizce adlarla da). Halka parkuru, hassas iniş, paket teslimatı, kare çiz, rüzgârlı gün; puan, yıldız ve en iyi skor.
- **Denge ve ağırlık merkezi:** pil üstte/altta seçilir, ileri-geri kaydırılır; ağırlık pastası, ağırlık merkezi işareti (3B), motor başına yük çubukları ve "ön motorlar %X fazla yükleniyor" uyarıları. Uçuş fiziği momentleri ağırlık merkezine göre hesaplar; dengesiz tasarım gerçekten burnunu düşürür, uçuş kartı I-terimiyle telafi eder.
- **Boru hattı denetimi görevi:** yerde ~58 m’lik kıvrımlı sarı bir boru hattı var (başta kırmızı vana). Aşağı bakan kamera hattı 0,45·h yarıçapta görür: `hatGor()`, hatta en yakın noktaya vektör `hatX()/hatY()`, hattın yönü `hatYon()`, sonu `hatSonu()`. Örnek kod P denetimi + ileri bakışla (hedef = konum + KP·sapma + 3 m·yön) hattı ~0,6 m ortalama sapmayla izler; hattın %90’ı görülmeli, sapma puanlanır.
- **Yasak bölgeler görevi (yol planlama):** hastane, trafo merkezi ve okulun üstü her yükseklikte uçuşa yasak (sahnede yarı saydam kırmızı hacimler). Kod bölgeleri `bolgeSayisi()`, `bolgeX1/Y1/X2/Y2(i)` ve `yasakMi(x, y, pay)` ile okur; örnek kod haritayı 2 m’lik ızgaraya böler, genişlik öncelikli aramayla (BFS) en kısa yolu bulur ve “düz görülen en uzak hücre” kuralıyla üç ara noktaya indirir. Bölgeye girmek görevi bitirir; uçulan yol kısaldıkça puan artar.
- **Orman geçidi görevi ve ön engel sensörü:** yeni ToF sensörü (4 m, `onMesafe()`, `mesafeYon(derece)`) ile üç sıra ağacın arasındaki geçitleri bul; taçların üstüne çıkmak yasak. Örnek kod sıra boyunca yana kayarak geçit arar.
- **Araç takibi görevi:** elips yolda ~2 m/s giden kara aracını (3B model, üstünde iniş platformu) 40 s boyunca 3–8 m yükseklikte izle. Yeni komutlar `hedefX()`, `hedefY()` ve beklemeyen `yonel(x, y, h)`; örnek kod aracın hızını kestirip öngörüyle izler (5 hazır tasarımın hepsi ★★★).
- **Hareketli araca iniş görevi:** oval yolda ~1,2 m/s giden aracın güvertesi artık fizikte gerçek bir zemin (üstüne inilir, araçla birlikte gidilir; yanından girilirse çarpma). Aşağı bakan kamera işareti yakından görür (`isaretGor()`, `isaretX/Y()`), `motorKapat()` güvertenin üstünde bırakır; lidarlı tasarımlarda irtifa güverteden ölçülür. Uçuş kartı, alçalma komutuna rağmen dikey hız yoksa yüksek bir yüzeye indiğini algılar. Örnek kod 5 tasarımın hepsinde ★★★; yeni tasarım görevi.
- **Arama-kurtarma görevi:** kayıp yürüyüşçü 40 × 28 m’lik alanda her denemede başka bir yerde (3B model, kesikli arama alanı çerçevesi). Termal kamera (`isiVar()`, `isiX/Y()`) yerde ~0,45·h yarıçapı görür; örnek kod 8 m aralıklı zikzak (biçerdöver) deseniyle tarar, ısı kaynağının üstüne gelip `isaretle()` ile bildirir ve eve döner. Bulma süresi puanlanır; yeni tasarım görevi.
- **Askılı yük görevi:** drone’un altında 3 m’lik ipin ucunda paket (kalkış ağırlığının %25’i) sallanır. İp yalnızca gerilince çeker (yay + sönüm), paket kendi kütlesi, hava sürüklemesi ve zeminle ayrı bir cisim olarak hesaplanır; sarkaç periyodu 2π√(L/g) ≈ 3,5 s (testle doğrulanır). Yeni API: `salinim()`, `salinimX/Y()`, `yukYerde()`; `yukBirak()` ipi çözer. Örnek kod yavaş uçar, salınımın dinmesini bekler, paketi 0,25 m’lik adımlarla yere koyup bırakır (5 tasarımın hepsinde ★★★). Paketin alana uzaklığı, bırakma yüksekliği, yere çarpma hızı ve en büyük salınım puanlanır; yeni tasarım görevi.
- **Pil bütçeli devriye görevi:** yıpranmış pil (tam dolu ama kapasitesi tasarıma göre ~1 dakikalık askıya indirilir) ile sekiz noktayı dolaş ve pil bitmeden eve dön. Örnek kod tüketimini ölçer (%/s), her noktadan önce “git + eve dön” süresini hesaplar ve gerekirse erken döner; hesapsız kod pil uyarısıyla yolda iner.
- **Fotoğraf keşfi görevi ve halka yarışı:** dört keşif işaretinin üstünden 4–10 m’de `fotografCek()`; Uç sekmesinde halkalar 1 → 4 sırayla geçilince tur süresi ve en iyi süre.
- **Arıza testi (Uç sekmesi):** seçilen motoru kes ya da pervanesini kır. Quad tek motorla dengesini kaybeder; heksada uçuş kartı ESC devir telemetrisinden motor kaybını algılar, mikser ölü motoru doyma hesabından çıkarır ve kalan beş motorla irtifayı korur.
- **Skor tablosu ve kayıt:** her görev için ilk 10 (tasarım adı, tarih); uçuş sekmesinden kara kutu CSV indirme. Görev editöründe API tamamlama (↑/↓, Enter/Tab) ve imza ipuçları.
- **İngilizce arayüz:** robot dünyası, pist editörü ve drone atölyesinin tüm metinleri dil seçimine uyar. Atölye boştayken çizim yapmaz (pil/ısı dostu).
- **İtki standı (devre):** 4S LiPo, ESC (servo darbesi, silahlanma, kalibrasyon, BEC), fırçasız motor + pervane, HX711 yük hücresi (`HX711` kütüphanesi) ve iki proje: *Drone motoru itki test standı*, *ESC kalibrasyonu ve Servo ile gaz*.

### İçerik
- **Seviye 20 · Robotik** (16 ders): motor ve tork · enkoderle ölçülü sürüş · PID ile çizgi takibi · robot kol kinematiği · denge robotu · sumo stratejisi · çizgi labirenti ve karar verme · çizgide engel (katmanlı davranış) · koridorun ortası (iki sensörle PD) · konvoy (PID ile takip mesafesi) · odometri (enkoderle konum hesabı) · paralel park (sonar konisi ve boşluk ölçümü) · jiroskop (kaygan zeminde yön tutma) · ışığa giden robot (Braitenberg aracı) · robot süpürge (alan kapsama) · hız denetimi (enkoder + PI ile tepede sabit hız).
- **Seviye 21 · Drone** (14 ders): itki ve pervane · motor KV, ESC ve LiPo · tasarım hesabı · uçuş kartı ve PID ayarı · uçuş modları · otonom görev kodu · engel algılama ve keşif uçuşu · hareketli hedefe hassas iniş · askılı yük (drone ve sarkaç) · yol planlama (yasak bölgeler ve BFS) · hat izleme (P denetimi ve ileri bakış) · kule denetimi (kutupsal koordinat ve yönelim) · çatı takibi (lidar, ön sensör ve yerden yükseklik) · rüzgârda hava ikmali (sürüklenme hesabı).
- **12 yeni tasarım görevi:** robot kol, sumo, denge, enkoder, PID çizgi, sekiz pistinde yarış; uzun uçuş tasarımı, aşımsız PID, halka parkuru, hassas iniş, teslimat, rüzgârlı gün. Drone görevleri atölyedeki tasarımı/PID’i/kodu başsız uçuşla puanlar.
- Sözlüğe 18 terim (tork, geri EMF, enkoder, kinematik, ters sarkaç, itki, T/W, KV, ESC, C değeri, airmode, ileri besleme, yer etkisi, failsafe…) ve 8 formül kartı; sınav havuzları.
- C yorumlayıcısı fonksiyon içi `static` değişkenleri destekler (ders çözümleri bunlarla doğrulanır).
- **Asistan:** drone atölyesi açıkken tasarım özeti asistana gider (“Drone tasarımımı açıkla”); yeni `drone_design` aracı tasarımı okur ya da değiştirir.

## Robot dünyası ve yapay zekâ asistanı (v1.19.0)

### 🤖 Robot dünyası

Devredeki motorlar bir arabanın tekerleklerini sürer, sensörler gerçek bir pisti görür. Kodu değiştirip robotun davranışını 3B olarak izlersin.

- **Fizik:**
  - iki tekerlekli diferansiyel sürüş; tekerlek hızı motorun simüle edilen geriliminden gelir;
  - ölü bölge ve atalet var;
  - duvara çarpınca robot durur ve çarpışma sayılır.
- **Sensörler:**
  - TCRT5000 / IR modülleri zemindeki siyah çizgiyi görür;
  - HC-SR04 ±15° koni içinde en yakın duvarı ölçer (ön, sağ, sol).
- **Pistler:** oval çizgi, sekiz, engel parkuru, labirent, serbest alan.
- **Ekran:** kamera takip / üstten / serbest; süre, tur, en iyi tur, çarpışma ve sensör değerleri.
- **Eşleme:** motorlar ve sensörler otomatik eşlenir; istersen açılır listelerden değiştirirsin.
- **İçerik:**
  - 3 yeni proje: **Çizgi izleyen**, **Engelden kaçan**, **Labirent çözen** robot (Uno + L298N + 2 TT motor + 2S Li-ion);
  - ders **12.5 Proje: çizgi izleyen robot**;
  - 3 tasarım görevi: tur at, engel parkurunu çarpmadan geç, labirentten çık.
- **Açmak için:** Araçlar sekmesi, komut paleti (Ctrl+K) ya da bir robot projesi.

### ✦ Yapay zekâ asistanı (Claude)

Sağ sütundaki **Asistan** devreni görür, açıklar ve istersen düzeltir.

- **Açmak için:**
  - üst çubuktaki ✦ düğmesi ya da **Ctrl+I**;
  - komut paleti;
  - parçaya sağ tık → **Asistana sor**.
- **Asistanın gördükleri** (her soruda): parçalar ve canlı V/I/P değerleri, bağlantılar, çözücü ve güvenlik uyarıları, kartın kodu, derleme hatası ve son seri çıktı.
- **Yapabildikleri:**
  - değer değiştirmek, parça eklemek/silmek, kablo bağlamak/sökmek;
  - kartın kodunu yeniden yazmak;
  - simülasyonu çalıştırıp sonucu kontrol etmek;
  - parçaları sahnede göstermek;
  - sıfırdan devre kurmak.
- **Geri alma:** yapılan her değişiklik yanıtın altında listelenir; **Değişiklikleri geri al** ya da Ctrl+Z ile geri alınır.
- **Anahtar ve çalıştığı yerler:**
  - masaüstü ve Android sürümlerinde, kendi Anthropic API anahtarınla çalışır;
  - fotoğraftan devre tanımayla aynı anahtar kullanılır;
  - anahtar cihazda saklanır (masaüstünde şifreli, yalnızca ana süreçte);
  - kullanım ücreti anahtarın hesabına yazılır;
  - tarayıcı sürümünde asistan yoktur.

### Düzeltmeler

- **Örtülü sahnede simülasyon hızı:** sahne bir pencerenin arkasındayken (robot, PCB, veri) simülasyon gerçek zamanın yaklaşık %75'inde kalıyordu; artık tam hızda.
- **PWM fazları:** sonuçlar ara dizi kurmadan birleşiyor; motorlu kart devrelerinde simülasyon %20–40 hızlandı.

## Android: hız ve uyumlu arayüz (v1.18.0)

**Performans** (ölçüm: 915×412, DPR 2.625, 4× yavaş CPU, yazılım GPU)

| Proje | Önce: çalışırken kare | Önce: draw call | Şimdi: çalışırken kare | Şimdi: draw call |
|---|---|---|---|---|
| 74HC595 ile 8 LED | 352 ms | 622 | 172 ms | 246 |
| Koşan ışık (555 + CD4017) | 220 ms | 372 | 57 ms | 141 |

- **Kare hızı sınırı:**
  - normalde 60 Hz;
  - dokunmatikte devre çalışırken ve dokunulmuyorken 30 Hz;
  - çizilecek bir şey yokken 20 Hz kontrol (boşta 0 çizim).
- **Daha az draw call:**
  - kablo uç kılıfları tek bir *InstancedMesh*'te birleşti;
  - sonuç değişmediyse sahne güncellemesi atlanır.
- **Kalite kademeleri:**
  - LED merceği gibi saydam malzemeler yüksek kademe dışında hafif sürümle çizilir;
  - doku anizotropisi kademeye bağlı;
  - Android uygulaması *dengeli* kademeyle başlar.
- **Tembel yükleme:** PCB editörü, fotoğraftan devre ve karta yükleme ilk açıldıklarında yüklenir; ana paket yaklaşık 78 KB küçüldü.
- **Arka plan:** uygulama arka plana geçince otomatik kayıt yapılır; telefon sensörleri, ses ve zamanlayıcılar durur, geri gelince devam eder.
- **Bellek:** parça yeniden kurulurken geometriler serbest bırakılır. PCB 3B önizlemesi yalnızca değişiklik olduğunda çizilir.

**Arayüz (Material Design 3, yatay telefon)**

- **Pencereler:** tüm pencereler tam ekran, 24 px köşeli ve çentik boşluklarına uygun. Bu pencereler: PCB editörü, veri laboratuvarı, sözlük, kod editörü, Wi-Fi, seri port, araçlar, cihazlar ve komut paleti.
- **Dokunma hedefleri:** düğmeler 40–48 dp, giriş alanları 44 dp. Sekmeler MD3 segmentli düğme olarak gösterilir.
- **Kod editörü:** klavye açılınca küçülür (`visualViewport`).
- **Hover:** fareyle üzerine gelince görünen bilgiler dokunmatikte hep görünür.
- **Sistem çubukları:** durum ve gezinme çubuğu MD3 yüzey rengini kullanır.
- **Geri tuşu:** sırayla bağlam menüsünü, açılır menüleri ve PCB 3B önizlemesini kapatır, ardından pencereleri kapatır.

## PCB tasarımı ve ESP32 Wi-Fi (v1.17.0)

**PCB tasarla (Gerber):** Dışa aktar menüsü, Araçlar sekmesi, komut paleti ya da masaüstünde *Dosya* menüsünden açılan editör, devreyi üretilebilir iki katmanlı baskı devre kartına dönüştürür:

- **Ağ listesi ve ayak izleri** devreden kendiliğinden çıkar: DIP entegreler 2,54 / 7,62 mm, 1. pin kare ped; pil, adaptör gibi kart dışı parçalar konnektöre, modül ve MCU kartları 2,54 mm başlığa dönüşür. Breadboard ve ölçü aletleri karta girmez.
- **Otomatik yerleştirme** (bağlantılara göre yay modeli, 1,27 mm ızgara) ve **otomatik yönlendirme**: 0,32 mm ızgarada 8 yönlü A*, iki katman ve via, besleme yolları 0,8 mm, sinyal 0,4 mm, açıklık 0,3 mm, söküp yeniden deneme. Tüm hazır projelerin %99'u tamamen, kurallara uygun olarak yönlendirilir. Yönlendirme Web Worker'da çalışır; arayüz donmaz.
- **Elle düzenleme:** parçayı sürükle (R döndürür), yolu seçip sil, tıklayarak 45° yol çiz (V katman değiştirir ve via koyar). Fare, tekerlek ve dokunmatik yakınlaştırma.
- **DRC** (kısa devre, açıklık, kart kenarı, bağlanmamış ağ) — listedeki öğeye tıklayınca o noktaya gider; bağlanamayan bağlantılar sarı kesikli çizgiyle gösterilir.
- **Çıktılar:** JLCPCB/PCBWay'e doğrudan yüklenebilir **Gerber ZIP** (RS-274X X2: üst/alt bakır, üst/alt maske, ipek baskı, kart dış hattı + Excellon delik dosyası), **PCB SVG** ve parçaların gerçek ölçülü modelleriyle **3B önizleme**; lehim maskesi rengi seçilebilir.
- Tasarım `.devre` dosyasında saklanır; devre sonradan değişirse editör "devre değişti, yeniden yönlendir" uyarısı verir.
- Yeni ders: **13.6 Kendi PCB'ni tasarla** (katmanlar, yol genişliği, açıklık, DRC, Gerber; adımlar editör durumundan otomatik denetlenir).

**ESP32 Wi-Fi:** `WiFi`, `WebServer` ve `PubSubClient` (MQTT) kütüphaneleri simülasyonda çalışır; ayrıntılar aşağıda.

## Yeni entegre projeleri (v1.16.2)

**Üniversite projeleri:** Projeler panelinde yeni **Üniversite** zorluk düzeyi ve üç grup altında 12 laboratuvar deneyi var. Her birinin ⓘ ayrıntısında bir **🧪 Laboratuvar föyü** açılır: amaç, kuram, tasarım hesabı tablosu, deneyin yapılışı (hangi alet, hangi ayar), beklenen sonuçlar (kuram ve simülasyon yan yana) ve rapor soruları. Simülasyondaki ölçümler otomatik testte kuramla karşılaştırılır.

- **Analog elektronik ve devre teorisi:** ortak emetörlü BJT yükselteç (çalışma noktası, baypaslı/baypassız kazanç) · üç op-amplı enstrümantasyon yükselteci ve NTC köprüsü · Sallen–Key Butterworth alçak geçiren süzgeç · op-amp gevşemeli osilatör · seri RLC rezonans, Q ve bant genişliği · op-amp integratör (kareden üçgen).
- **Güç elektroniği ve kontrol:** ayrık buck ve boost dönüştürücü (görev oranı–çıkış, dalgalanma) · köprü doğrultucu, filtre ve 7805 regülasyonu · Arduino ile dijital PI denetimi (RC tesis, aşım ve yerleşme).
- **Sayısal ve gömülü sistemler:** 6 bit R-2R merdiven DAC ile dalga üreteci · 74HC74 ile 3 bit senkron yukarı sayıcı.

**Projeler → Entegreler** grubu 5 projeden 15 projeye çıktı. Yeni 10 proje, katalogda olup daha önce hiçbir projede kullanılmayan entegreleri tanıtır ve her birinin davranışı otomatik testle doğrulanır:

| Proje | Entegre | Ne görürsün |
| --- | --- | --- |
| 555 tek atımlık zamanlayıcı | NE555 | Butona dokun, LED ≈1,1 sn yanıp kendiliğinden söner |
| 555 ile PWM görev oranı | NE555 + 2 diyot | Pot, frekansı değiştirmeden yanık kalma oranını ayarlar |
| NAND ile SR mandal | 74HC00 | SET/RESET butonları; bir bitlik hafıza, açılışta sıfırlanır |
| Yarım toplayıcı | 74HC86 + 74HC08 | TOPLAM (XOR) ve ELDE (AND) LED'leri |
| NOT kapısı evirici | 74HC04 | Buton basılıyken LED söner |
| D flip-flop ile frekans bölücü | 555 + 74HC74 | İkinci LED, saatin yarı hızında yanıp söner |
| Elektronik zar | 555 + CD4017 | Basılı tut, bırak: 6 LED'den biri sabit kalır |
| 4 kademeli voltaj göstergesi | LM339 | Pot çevrildikçe LED çubuğu dolar |
| Optokuplör ile yalıtım | PC817 | İki ayrı beslemeli devre ışıkla haberleşir |
| L293D ile motor yön kontrolü | L293D | İki anahtar motoru ileri/geri sürer ya da durdurur |

Düzeltme: açık kollektörlü karşılaştırıcılar (LM339, LM393) dev kazançla doğrusallaştırılırken Newton adımı ıraksayıp "Devre çözülemedi" diyebiliyordu; sınırlanan adımlarda kazanç sabit tutularak giderildi.

## Denetim ve performans (v1.16.1)

Uygulama baştan sona tarandı: 101 proje, tüm ders devreleri, cihazlar ve tasarım görevleri (238 devre) gerçek uygulamada açılıp çalıştırıldı; 181 parçanın her biri eklenip teknik kartı, küçük resmi ve özellik paneli denendi. Sayfa hatası, NaN ya da beklenmeyen yanma yok. Düzeltilenler: küçük resim kuyruğunun takılması, dar sahnede araç çubuğu çakışması, Kod sekmesinin boş kalması, sığdır payı.

**Pil ve ısınma (özellikle Android):**
- **İsteğe bağlı çizim:** sahne yalnızca bir şey değiştiğinde çizilir (kamera, düzenleme, simülasyon çalışırken). Duraklatılmış ve dokunulmayan sahnede çizim **0 kare/sn**; eskiden her ekran yenilemesinde (60 kare/sn’ye kadar) yeniden çiziliyordu. Uygulama arka plandayken, sekme gizliyken ve 2B şema açıkken 3B döngü tamamen durur.
- **Statik gölge:** gölge haritası yalnızca parça/kablo yeri değişince yenilenir (sim çalışırken en çok 5 Hz).
- **Otomatik kalite (varsayılan):** kare hızı 2 sn boyunca 45 fps'nin altına inerse kalite bir kademe düşer (Yüksek → Dengeli → Dengeli 1,25× → Pil tasarrufu), hızlanınca geri çıkar. Ayarlardan elle bir kalite seçersen sabit kalır. Kaliteye göre LED ışık sayısı 6 / 3 / 0.
- **Simülasyon bütçesi:** dokunmatik cihazlarda kare başına 8 ms (masaüstünde 14 ms); kalite en alt kademelere indiyse daha da azalır. Duraklatılmışken arayüz saniyede bir yenilenir, görünmeyen paneller (analiz, malzeme listesi, ölçüm grafiği) hiç güncellenmez.

**Daha hafif sahne:**
- Hareketsiz model parçaları malzemeye göre birleştirilir: parça başına mesh sayısı ~%48 az (181 parçanın tamamında canlandırılan hiçbir parçaya dokunulmadığı doğrulandı).
- Kablolar renk başına ortak malzeme kullanır, metal uçlar ve pin halkaları tek örneklenmiş mesh'te çizilir; tüp geometrisi ~%45 daha az üçgen.
- Çözücü: matris tamponu yeniden kullanılır, seyrek satırlarda eleme kısalır (74HC595 projesinde adım süresi ~%30 kısaldı).
- Sahne üstü bulanıklık (backdrop-filter) efektleri kaldırıldı; dokunmatik cihazlarda tüm bulanıklıklar kapalı.
- Yazı dokuları önbellekte; parça küçük resimleri kalıcı önbellekte ve yalnızca ekranda görününce çizilir.

## Gerçek ölçülü 3B modeller ve 60 yeni parça (v1.16.0)

- **Tüm parçalar baştan modellendi:** her parça üretici datasheet ölçülerine göre koddan (prosedürel) çiziliyor — 1 sahne birimi = 5,08 mm, bacak aralığı 2,54 mm. Dirençlerde gerçek gövde boyları (⅛–2 W) ve renk bantları, elektrolitiklerde boy tablosu, kılıf baskısı ve havalandırma çentiği, LED’lerde flanşlı kubbe ve iç örs/çubuk, TO-92 / TO-126 / TO-220 kılıflar ve üst yazıları, DIP entegrelerde çentik, pin-1 noktası ve üretici yazısı; modüllerde gerçek PCB (lehim maskesi, serigrafi pin adları, SMD parçalar, montaj delikleri, başlık pinleri).
- **Canlı ayrıntılar:** ölçü aletlerinde gerçek ekranlar ve ibreler (multimetre 7 segmentli, ampermetre/voltmetre otomatik ölçek), 7 segment göstergelerde parça parça yanan segmentler, solenoit pistonu ve yayı, lazer noktası ve ışını, bükülen flex sensör, su seviyesine göre ıslanan sensör, aşırı gerilimde kömürleşen tantal, röle modülünde tetik jumper'ı ve kontak sarsıntısı.
- **Hazır devreler kendini düzenler:** gerçek boyutlu modeller (masa güç kaynağı, 16×2 LCD, RC522…) komşularına binmesin diye proje, ders ve cihaz devreleri yüklenirken breadboard'a takılı olmayan parçalar en yakın boş yere kaydırılır; kablolar uçlara bağlı olduğundan devre değişmez.
- **DIP entegreler gerçek 0,3" (7,62 mm) aralıkta:** breadboard’un e–f sıralarına oturur. Eski kayıtlar (dosya sürümü 2) açılırken entegreler otomatik olarak aynı şeritlere kaydırılır.
- **60 yeni parça** (hepsi elektriksel modelli, teknik bilgi kartlı, fiyatlı):
  - *Mantık:* 74HC02, 74HC14 (Schmitt), 74HC10/11/27 (3 girişli), CD4001, CD4011, CD4069, CD4070, CD4071, CD4081, CD4093.
  - *Analog:* µA741, TL072, LM324, LM393 ve LM339 (açık kollektör karşılaştırıcı), MCP6002 (raydan raya), LM386 ses yükselteci.
  - *Güç:* L7809, L7812, 78L05, LP2950-3.3, LM2940 (LDO), TL431 ayarlı referans.
  - *Yarı iletken ve koruma:* tristör (2N5060, mandallanır), triyak (BT136), TVS diyot, varistör, BPW34 fotodiyot, resetlenebilir PTC sigorta.
  - *Pasif:* kristal (16 MHz / 32,768 kHz), tantal kondansatör, SIP-9 direnç dizisi, ferrit boncuk.
  - *Anahtar ve bağlantı:* kollu anahtar (MTS-102), rocker (KCD1), makaralı mikro switch, 12 mm kapaklı buton, DC jak + adaptör, USB-C güç girişi, LiPo pil, 2’li / 3’lü vidalı klemens.
  - *Çıkış:* pasif piezo disk, mini su pompası, TT redüktörlü motor, KY-008 lazer, Peltier (TEC1-12706), elektromıknatıs.
  - *Modüller:* TCRT5000 çizgi sensörü, su seviye sensörü, MQ-135 hava kalitesi, MQ-7 CO, KY-018 ışık modülü, MAX4466 mikrofon, ML8511 UV, ADXL335 ivmeölçer, esneklik sensörü, FSR402 kuvvet sensörü.
- **5 yeni proje (“Yeni parçalarla”):** tristörlü kapı alarmı, TL431 hassas 5 V referans, karanlık algılayıcı (LM393 + LDR modülü), Schmitt NAND flaşör (CD4093), LM386 ses yükselteci.

## Cihazlar nasıl çalışır? (v1.14.0)

Sol raydaki **Cihazlar** sekmesi (Android'de alt çubukta) günlük hayattaki 16 elektronik cihazın içini açar: LED ampul, telefon şarj aleti, mikrodalga fırın, buzdolabı termostatı, saç kurutma makinesi, çamaşır makinesi, TV kumandası, akıllı telefon, kablosuz kulaklık, dijital termometre, duman dedektörü, hareket sensörlü lamba, kapı zili, otomatik kapı, elektrikli scooter ve güneş enerjili bahçe lambası.

- Kategori çipleri (ev aletleri, kişisel elektronik, güvenlik ve bina, enerji ve ulaşım) ve cihaz/parça araması (ör. “röle” yazınca röle kullanan cihazlar).
- Her cihazda adım adım **çalışma prensibi**, tıklanabilir **blok şeması** (bloğa dokununca ilgili parça vurgulanır) ve **içindeki elektronik parçalar**: kütüphanedeki parçalar 3B küçük resim ve teknik bilgi kartıyla gösterilir; magnetron, kompresör gibi kütüphane dışı parçalar ad ve göreviyle yazılır.
- Güvenlik notu ve “Biliyor muydun?” bilgisi.
- 10 cihazın sadeleştirilmiş devresi **Simülatörde aç** ile doğrudan yüklenir (LED ampul sürücüsü, şarj aleti, kumanda, termostat, saç kurutma makinesi, duman dedektörü, hareket lambası, kapı zili, otomatik kapı, bahçe lambası); 6 cihazda en yakın hazır proje açılır. Hepsi testlerle yanmadan, beklenen davranışla çalıştığı doğrulanmıştır.

### Arayüz (v1.14.0)

- Uygulama ilk açılışta **boş tezgâhla** açılır (önceden Trafik ışığı projesi yükleniyordu). Projeler panelden tek tıkla açılabilir.
- **Seç, Kablo ve Alan** araçları sahnenin üst araç çubuğunda, 3B/Şema ve etiket düğmeleriyle aynı sırada durur. Dar sahnede yalnız simgeleri görünür; telefonda üstteki çip satırında, Android yatay düzende sol rayda kalırlar.

### Çözücü: rejeneratif anahtarlama (v1.14.0)

İki transistörlü flaşör gibi pozitif geri beslemeli devrelerde anahtarlama anında eski çözüm ortadan kalkar ve devre uzaktaki yeni duruma sıçrar. Newton yöntemi bu noktada iki çözüm arasında gidip geliyordu; kabul edilen yakınsamamış ara çözümler megavat mertebesinde sahte güç gösterip transistörü ya da LED'i yakıyordu. Artık:

- Yakınsamayan adımda **sözde-zaman sürekliliği** devreye girer: her düğüm bir önceki çözüme küçük bir parazitik kapasite gibi bağlanır, devre yeni duruma gevşetilir ve bağ sıfıra indirilir.
- Yine de yakınsamazsa zaman adımı ikiye bölünerek yeniden denenir.
- Yakınsamamış bir çözüm ısı modeline katılmaz; parçalar yalnız fiziksel akımlarla yanar.

## Ad değişikliği: Pinova → Arcyra (v1.13.1)

Uygulamanın adı **Arcyra** oldu (Pinova adı başka bir kuruluşça kullanıldığı için). Pencere başlığı, logo yazısı, Windows kurulum dosyaları (`Arcyra-<sürüm>-…exe`), Android uygulama adı, dışa aktarılan şema/PDF/SPICE başlıkları ve sertifika güncellendi. Uygulama kimliği ve kayıtlı veriler değişmedi: eski sürümün üzerine kurulur, projeler ve ilerleme korunur.

## Tesisat sekmesi (v1.13.0)

Sol raydaki **Tesisat** sekmesi (Android'de alt çubukta) ev ve küçük işyeri iç tesisatı için ön hesaplar yapar. Her hesap formülü ve ara adımları gösterir, girilen değerler bir sonraki açılışta hatırlanır.

- **Mekân tasarımı (tek kısım):** oda ölçüleri ve şekli, mekân türü, armatür modeli ve prizler aynı yerde ayarlanır; önizlemedeki oda bunlarla birlikte güncellenir. Armatür sayısı lümen yöntemiyle önerilir (hedefin %90'ı kabul edilir; tam ızgara için fazladan armatür eklenmez, 5 armatür 3 + 2 gibi sıralara dağılır); avize dekoratif ana armatür sayılır ve odaya bir tane konur (≈ 25 m² başına bir), eksik ışık için ek armatür önerilir. Priz sayısı oda türü ve alana göre konutta yaygın asgari donanımla önerilir (ör. 20 m² salon 4, 11 m² yatak odası 3, banyo 1, koridor 1–2; mutfakta yalnız tezgâh prizleri). İkisi de elle girilebilir; hedefin altında ya da çok üstünde kalınca uyarı çıkar. Konut hedefleri: salon 150 lx, mutfak 200 lx, yatak odası 100 lx, çocuk odası 150 lx, çalışma odası 300 lx (masaya masa lambası). Önizlemedeki **🔍💡 / 🔍🔌** düğmeleri seçili armatürü ya da prizi odadan çıkmadan yakından gösterir; tekrar basınca oda bırakıldığı açıdan geri gelir.
- **Linye planlayıcı:** aydınlatma, priz ya da özel hat için toplam güç, akım, sigorta (B10/B16…), kablo kesiti ve gerilim düşümü; linye başına lamba/priz sayısı uyarıları.
- **Kablo kesiti ve gerilim düşümü:** tek/üç faz, bakır/alüminyum; Ib ≤ In ≤ Iz kuralı ve %e sınırına göre en küçük uygun kesit, tüm adayların tablosuyla.
- **Daire talep gücü:** kurulu güç, eşzamanlılık (ilk 8 kW %60, kalanı %40), akım ve ana sigorta.
- **Enerji tüketimi ve fatura:** günlük/aylık/yıllık kWh ve TL; akkor, halojen ya da tasarruflu lambadan LED'e geçince yıllık tasarruf.
- **Armatür bilgisi:** 11 tür (gömme downlight, LED panel, plafonyer, spot, ray spot, sarkıt, etanj, LED şerit, avize, UFO, aplik) ve yaklaşık 30 model; güç, ışık akısı, renk sıcaklığı, CRI, IP, ışın açısı ve ölçü tablosu, artı/eksi yanlar, montaj notları Mekân tasarımında seçili modelin altındaki açılır kutuda. Model seçilince değerler forma dolar, ışın açısı hesaba katılır ve uygunsuz seçimlerde uyarı çıkar.
- **Priz bilgisi (Mekân tasarımında açılır kutu):** topraklı, çocuk korumalı, ikili, USB'li, IP44, sıva üstü IP54, CEE 230 V / 400 V, tezgâh içi açılır, TV ve data prizi; standart, koruma, montaj yüksekliği ve kullanım ipuçları.
- **3B mekân önizlemesi:** girilen değerlerle oda yanda canlandırılır: armatürün akısı ve ışın açısıyla hesaplanan ışık ve gölgeler, parke/seramik/beton zemin, kapı, pencere ve oda türüne göre mobilya. **🔌 Tesisat** düğmesi duvarları saydamlaştırır; aydınlatma, priz, klima, fırın ve TV/data hatları renkli olarak tesisat bölgelerinden (tavandan ve yerden 15–45 cm şeritler, köşe ve kapı kenarında dikey inişler) geçer, göstergede kesit, sigorta ve metraj yazar. Armatür ve priz katalogları da göz hizasından, priz kasa/mekanizma/çerçeve parçalarıyla gösterilir.
- **Oda şekli ve plan çizimi:** Mekân tasarımında **Oda şekli** dikdörtgen, L, T, U ya da **Çizilmiş plan** seçilir. **✏️ Planı çiz** penceresinde duvarlar sürüklenerek taşınır (5 cm ızgara), seçili duvarın boyu yazılır, **＋ Girinti** ile duvara niş/girinti eklenir, **⇤ Düzle** girintiyi kaldırır; köşeler 90°'dir. Kaydedince uzunluk ve genişlik planın dış ölçüsü olur; bu ölçüler değiştirilince plan orantılı ölçeklenir. Hesap planın gerçek alanıyla yapılır (oda indeksi k = 2·A / (hm·P)); armatürler planın dikdörtgen bölümlerine alanlarıyla orantılı dağıtılır (1 m'den dar nişlere armatür konmaz), ısı haritası yalnız plan içinde çizilir. 3B önizlemede zemin, tavan ve her duvar plana göre kurulur; kapı en öndeki ön duvara, pencere en arkadaki arka duvara, tablo / antreden gelen hat kapının yanındaki duvara, klima en uzun sağ duvara gelir. Tesisat güzergâhları duvarları köşe köşe izler, tavandaki lamba hattı plan dışına çıkmaz; eşyalar plan içinde aynı kurallarla yerleşir. Eğik (90° olmayan) duvarlar henüz desteklenmez.
- **Mekânda yürüme:** Önizlemedeki **🚶 Yürü** düğmesi kamerayı göz hizasına (1,62 m; 🧒 ile çocuk boyu 1,10 m) indirir ve odaya kapıdan girilmiş gibi başlatır. Masaüstünde W A S D / ok tuşlarıyla yürünür (Shift koşar, ←/→ döner), fareyle sürükleyerek etrafa bakılır, zemine tıklanınca oraya yürünür. Telefonda sol alttaki joystick ile yürünür, ekran sürüklenerek bakılır, dokunulan yere gidilir; yürüme kipi telefonda tam ekran açılır (⛶ ile masaüstünde de). Duvarlardan ve eşyalardan geçilmez (halıların üstünden geçilir), duvar ve eşya kenarı boyunca kayılır; L/T/U ve çizilmiş planlarda da plan dışına çıkılmaz. Yürürken **Tesisat** açılıp kabloların duvardan nereden geçtiğine içeriden bakılabilir. Esc ya da **Çık** önceki görünüme döner.
- **Sigorta kutusunun yeri:** Elektrik İç Tesisleri Yönetmeliği md. 51'e göre dağıtım tablosu merdiven başı gibi ortak alana değil, ait olduğu bağımsız bölümün içine konur. Önizlemede daire tablosu yalnız **Antre / koridor** mekânında girişin yanında (ve tek mekânlı işyerlerinde: mağaza, atölye, depo) durur. Salon, yatak/çocuk/çalışma odası, mutfak, banyo ve sınıfta tablo yoktur; hatlar antredeki tablodan duvar içinden üst tesisat bölgesindeki geçiş buatına gelir.
- **Eşya ekleme:** **🛋 Eşyalar → ＋ Eşya ekle** ile 74 modellik katalogdan odaya eşya konur: oturma (üçlü/ikili/köşe kanepe, berjer, sallanan sandalye, bank, puf, armut koltuk), masa ve sandalye (orta/yan sehpa, 4 ve 6 kişilik yemek takımı, yuvarlak masa, konsol, sandalye, çalışma masası, ofis ve oyun koltuğu), yatak odası (çift/tek kişilik yatak, ranza, makyaj masası, komodin, şifonyer, gardırop, boy aynası), çocuk (bebek beşiği, mama sandalyesi, oyuncak sandığı), depolama (kitaplık, küp raf, camlı vitrin, büfe, TV ünitesi, ayakkabılık, portmanto, yazıcı dolabı), mutfak (mutfak adası, bar taburesi), beyaz eşya ve elektrikli cihazlar (buzdolabı, ocaklı fırın, çamaşır/bulaşık/kurutma makinesi, derin dondurucu, salon tipi klima, vantilatör, hava temizleyici, şömine, robot süpürge, hoparlör), hobi ve dekor (piyano, gitar, akvaryum, koşu bandı, kondisyon bisikleti, spor matı, lambader, bitki, halılar, çamaşır sepeti, çöp kovası) ve duvar eşyaları (tablo, saat, raf, ayna, duvar dolabı, askılık, aplik, mantar pano, duvara monte TV). Eklenen eşya aynı kurallarla ilk uygun boş yere konur; **🗑 Kaldır** (ya da Del) seçili eşyayı odadan çıkarır.
- **Eşya düzenleme:** seçili eşyanın ana rengi **🎨** ile değiştirilir, boyutu **−/＋** ile %60–160 arasında ölçeklenir (büyüyen eşya çakışırsa en yakın uygun yere kayar, yer yoksa büyümez), **⧉ Çoğalt** yanına aynı renk ve boyutta bir kopya koyar, **↺** rengi ve boyutu ilk haline döndürür. Renk ve boyut da yerleşimle birlikte saklanır.
- **Zemin ve duvar rengi:** **🎨 Renkler** panelinden 14 zemin (meşe, ceviz, açık, beyaz ve koyu ahşap, gri laminat, açık/koyu/mavi seramik, mermer, terrakota, beton, bej ve gri halıfleks) ve 16 duvar boyası ya da serbest renk seçilir; duvar fayans da yapılabilir. Seçim oda türüne göre bu cihazda saklanır, **↺ Varsayılan** oda türünün kendi kaplamasına döndürür.
- **Eşya yerleşimi ve taşıma:** mobilya kurallarla yerleşir: eşyalar birbirine girmez; kapının açılma alanı, pencerenin önü, sigorta kutusu, zayıf akım kutusu ve anahtarın önü boş kalır (pencere altına yalnız alçak eşya ve radyatör gelir). **🛋 Eşyalar** ile eşyalar sürüklenir (duvar eşyaları duvar boyunca kayar), **⟳ Döndür** (ya da R) 90° çevirir, **↺ Sıfırla** ilk yerleşime döndürür. Geçersiz yere bırakılan eşya nedenini yazarak (ör. "kapının önü") son uygun yerine döner; yerler oda türüne göre bu cihazda saklanır.
- Altta güvenlik notları (kaçak akım rölesi, topraklama, banyo). Hesaplar öğrenme ve ön boyutlandırma içindir; gerçek tesisatı yetkili elektrikçi yapmalıdır.

## Marka (v1.12.0, ad v1.13.1, logo v1.14.0)

**Arcyra**: *arc* (elektrik arkı, devredeki ilk kıvılcım) kökünden türetilmiş özgün bir ad. Logo (v1.14.0) 45° döndürülmüş, köşeleri yuvarlatılmış **mor bir kesme taştır**: dört eğimli yüzü (sol üstte açık lavanta, sağ altta koyu indigo) ve ortada düz bir tablası var. Tablada parlayan altın bir **şimşek** durur; şimşeğin üst ucunda küçük bir kıvılcım çakar, alt ucundan ince bir altın tel taşın alt köşesindeki **lehim pedine** iner. Yani enerji (şimşek) devreye (tel ve ped) bağlanır. Yazı kalın geometrik harflerle, çok açık lavanta renkte "Arcyra".

- Özgün tasarım görseli: `build/brand/arcyra-logo.webp`. Uygulamadaki logo bu görselin vektör (SVG) yeniden çizimidir; 16 px favicon'dan açılış ekranına kadar her boyutta keskin kalır. 16–24 px için sade bir sürüm (düz dolgulu taş ve şimşek, tel ve ped olmadan) kullanılır.
- Ana kaynak: `src/brand/logo.js` (SVG). Tüm PNG'ler buradan üretilir: `npm run icons` (`build/icon.png` 1024 px exe ikonu, `assets/*` Capacitor kaynakları, Android başlatıcı ikonları + uyarlanır ikon katmanları + açılış ekranları).
- Uygulama kimliği (`com.devre3b.app`) ve kayıtlı veriler değişmedi: eski sürümün üzerine kurulur, projeler ve ilerleme korunur.

## Özellikler

### Malzeme kütüphanesi (224 parça)

| Kategori | Parçalar |
| --- | --- |
| Kaynaklar | Pil (AA, AAA, 9 V, CR2032, Li-ion 18650, 4×AA veya özel; isteğe bağlı gerçekçi boşalma), güneş paneli, ayarlı DC güç kaynağı, AC kaynak (6–230 V, 50/60 Hz), toprak (GND) |
| Pasif | Direnç (renk bantlı), potansiyometre, LDR, NTC termistör, seramik ve elektrolitik kondansatör, süperkapasitör (1 F), bobin, sigorta, transformatör |
| Yarı iletken | Diyot, Schottky, zener, LED (6 renk), RGB LED, köprü diyot, NPN/PNP transistör, Darlington (TIP120), N-MOSFET, P-MOSFET (IRF9540), kızılötesi LED |
| Entegre | 555 zamanlayıcı, LM358 op-amp, 74HC00/08/32/86/04 mantık kapıları, 74HC595 kaydırma yazmacı, 74HC74 D flip-flop, CD4017 onluk sayıcı, L293D motor sürücü, 7805 / AMS1117 / ayarlı LM317 regülatör, PC817 optokuplör |
| Modüller | Servo (SG90), 16×2 / 20×4 LCD (I2C), HC-SR04 mesafe, DHT11/22 sıcaklık-nem, PIR hareket, NeoPixel şerit/halka, joystick, step motor (28BYJ-48 + ULN2003), toprak nem sensörü, OLED 128×64 (SSD1306), 4×4 tuş takımı, döner enkoder, IR alıcı + kumanda, TM1637 4 haneli gösterge, MAX7219 8×8 LED matris, MPU6050 ivme/jiroskop, HC-05 Bluetooth (telefon paneliyle) |
| Sensörler (v1.2) | MQ-2 gaz/duman, ses (mikrofon), yağmur, alev, ACS712 akım, BMP280 basınç/yükseklik, BH1750 ışık (lüks), Hall manyetik, IR engel, dokunmatik (TTP223) |
| Motor ve güç (v1.2) | L298N çift motor sürücü, 5 V röle modülü, LM2596 buck dönüştürücü, TP4056 Li-ion şarj, titreşim motoru, 12 V fan, solenoid kilit, IRF520 MOSFET modülü |
| Ekran / arayüz (v1.2) | Trafik ışığı modülü, 12 V RGB LED şerit, 4 haneli 7 segment (çoklama, göz kalıcılığı), sürgülü potansiyometre |
| Telefonla beslenen (v1.3) | SW-420 titreşim sensörü, QMC5883L pusula, NEO-6M GPS (NMEA, TinyGPSPlus) |
| Haberleşme / IoT (v1.2) | RC522 RFID okuyucu (seçilebilir kartlar), nRF24L01 kablosuz (iki kart arası), DS3231 gerçek zaman saati, SD kart modülü (dosyalar panelde görünür, indirilebilir) |
| Giriş / Çıkış | Anahtar, çift yönlü (SPDT) anahtar, 4’lü DIP anahtar, reed (manyetik) anahtar, eğim anahtarı, buton, röle, fototransistör, LM35 sıcaklık sensörü, ampul, DC motor, buzzer, hoparlör (8 Ω), 7 segment gösterge, 10’lu LED bar |
| Ölçü | Osiloskop (2 kanal, ×1/×10 prob, büyük ekran, Vpp/frekans), sinyal jeneratörü, multimetre (V⎓, V∿, A, Ω, süreklilik; VΩmA, COM ve 10A jakları, sigortalı), ampermetre, voltmetre, mantık probu, 8 kanallı mantık analizörü |
| Montaj | Breadboard (yarım / tam) — parçaları deliklere sürükleyince bacaklar otomatik takılır; delikli pertinaks, şeritli pertinaks ve PCB kitleri (LED, 555 flaşör, transistörlü anahtar) — parçalar deliklere aynı şekilde oturur (bacaklar ızgaraya hizalı; ızgaraya tam oturmayan modüller en yakın deliğe kaydırılır), havya ile lehimlenir; not kartı |
| Yeni (v1.16) | 74HC02/14/10/11/27, CD4001/4011/4069/4070/4071/4081/4093, µA741, TL072, LM324, LM393, LM339, MCP6002, LM386, L7809/L7812/78L05/LP2950/LM2940, TL431, tristör, triyak, TVS, varistör, fotodiyot, PTC sigorta, kristal, tantal, direnç dizisi, ferrit, kollu/rocker/mikro anahtar, kapaklı buton, DC jak, USB-C, LiPo, vidalı klemens, piezo, su pompası, TT motor, lazer, Peltier, elektromıknatıs, TCRT5000, su seviye, MQ-135, MQ-7, KY-018, MAX4466, ML8511, ADXL335, esneklik ve FSR sensörleri |
| Kartlar | Arduino Uno, Arduino Nano, ESP32 DevKit, Raspberry Pi 4, Raspberry Pi Pico |

### Gerçekçi simülasyon

- Düğüm gerilimi analizi (Ohm + Kirchhoff). Diyot, LED, transistör ve MOSFET için Newton-Raphson; kondansatör ve bobin için zaman adımlı çözüm (ikinci dereceden Gear/BDF2 tümleme: AC ve rezonans devrelerinde yapay sönüm yok, eşit olmayan adımda geri Euler’e düşer).
- LED seri direnç olmadan **yanar**, elektrolitik kondansatör ters bağlanınca **patlar**, sigorta **atar**, ampul aşırı güçte **yanar**, direnç ısınır.
- Aşırı yüklenen parçalar ısınır, **duman çıkarır** ve uzun süre aşırı yükte **yanar** (alev efekti). Yanan parça "Yenisiyle değiştir" ile onarılır.
- Gerçekçi pil boşalması (mAh kapasite, boşalma eğrisi, kalan süre), şarj edilebilir Li-ion, güneş paneli ile şarj.
- Direnç/kondansatör toleransları (±%1–20), isteğe bağlı olarak simülasyona uygulanır.
- **Ölçü aletlerinin bağlantı noktaları:** her alet ve tezgâh kaynağı ucunda renk kodlu bir bağlantı direği ve zemine basılı adı vardır (VΩmA, COM, 10A, CH1, CH2, GND, +, −, L, N, D0…D7). Kablo direğin tepesine oturur; aletin kendi probu ya da timsahı direği tutar. Direğe, proba ya da timsaha tıklamak ucu seçer. 2B şemada da uç adları yazar.
  - **Multimetre:** üç jak gerçektir. VΩmA jakı akım kademesinde 0,1 Ω şöntlü ve 400 mA sigortalı; 10A jakı 0,01 Ω şöntlü ve 10 A sigortalıdır, her kademede COM’a bağlıdır. Sigorta atınca ekranda `FUSE` yazar, "Sigortayı değiştir" ile onarılır. Akım kademesinde kaynağa paralel bağlama, probu 10A jakında unutup gerilim ölçme ve 400 mA’e yaklaşma durumlarında uyarı çıkar. Kırmızı prob kablosu, teli takılı olan jaka çizilir.
  - **Osiloskop:** kanal başına ×1 (1 MΩ) / ×10 (10 MΩ) prob seçimi; ×10 yüksek empedanslı düğümü on kat daha az yükler.
  - **Mantık analizörü:** uçlar 0,75 birim aralıklı, tel renkleri etiketlerle aynı sıradadır.
- **Bode çizici:** sinyal jeneratörü + osiloskoplu devrede frekans taraması; kazanç (dB) ve faz grafiği, −3 dB noktası.
- **Arıza bulma oyunu** (Projeler sekmesi): devreye gizli bir arıza konur, multimetreyle ölçüp bozuk parçayı bul.
- Kablolarda akım parçacıkları, gerilime göre renklendirme, duraklatma / hızlandırma (0,1×–1000×) ve sıfırlama.

### Kartları kodla programlama

- **Arduino Uno / Nano / ESP32:** Arduino C/C++ — `setup()`, `loop()`, `pinMode`, `digitalWrite/Read`, `analogWrite/Read`, `delay`, `millis`, `tone`, `map`, `pulseIn`, `shiftOut`, `Serial.print/println/printf`, diziler, fonksiyonlar, `switch`, `#define`. Kütüphaneler: `Servo`, `LiquidCrystal_I2C`, `DHT`, `Adafruit_NeoPixel`, `Stepper`, `Wire`, `Adafruit_SSD1306`, `Keypad`, `IRremote`, `TM1637Display`, `LedControl`, `MPU6050_light`, `SoftwareSerial`; ESP32'de `WiFi`, `WebServer` ve `PubSubClient` (MQTT). Seri girişten okuma (`Serial.available/read/readStringUntil/parseInt`), kesmeler (`attachInterrupt`), 2B diziler.
- **Raspberry Pi 4:** Python — `RPi.GPIO` (BCM/BOARD, PWM), `gpiozero` (`LED`, `PWMLED`, `Button`, `Buzzer`, `Servo`, `AngularServo`, `DistanceSensor`, `MotionSensor`), `RPLCD`, `adafruit_dht`, `time.sleep`.
- **Raspberry Pi Pico:** MicroPython — `machine.Pin` (`irq` kesmeleri dahil), `PWM`, `ADC`, `I2C`, `dht`, `neopixel`, `i2c_lcd`, `ssd1306`, `time.sleep_ms`. Python'da `input()` seri porttan satır bekler; gpiozero `when_pressed` desteklenir.
- **Seri çizici:** `Serial.println(deger)` ile yazdırılan sayılar grafik olarak çizilir (Metin / Grafik sekmesi).
- **Hata ayıklayıcı:** satır numarasına tıklayarak kesme noktası koy; program o satırda durur, değişkenler panelde görünür, `F10` adım, `F8` devam. Çalışan satır düzenleyicide vurgulanır.
- Kod düzenleyicide **renkli sözdizimi**, **otomatik tamamlama**, satır numaraları, hazır örnekler ve satır bazlı Türkçe hata mesajları; `Serial`/`print` çıktısı seri port ekranında, pin durumları canlı tabloda.
- Programlar simülasyon zamanıyla senkron çalışır: `delay(500)` gerçekten yarım saniye bekletir, LED gerçekten yanıp söner.

### Hazır projeler (127 adet)

Temel devreler; breadboard üzerinde LED, RC, transistörle motor, zener; Arduino ile Blink, trafik ışığı, buton, potansiyometre, kayan ışık, 7 segment, buzzer; Raspberry Pi/Pico ile LED, buton, servo, mesafe sensörü; entegrelerle 555 flaşör, LDR + LM358 gece lambası, AND kapısı, 74HC595 ile 8 LED, 7805 regülatör, 555 tek atım ve PWM, NAND ile SR mandal, yarım toplayıcı, NOT kapısı, D flip-flop ile frekans bölücü, elektronik zar (555 + CD4017), LM339 voltaj göstergesi, PC817 optokuplör, L293D ile motor yönü; modüllerle servo, LCD hava durumu, park sensörü, NeoPixel, step motor; ölçümle trafo + doğrultucu, RC filtre ve Bode taraması, güneş paneliyle pil şarjı; yeni modüllerle OLED sıcaklık göstergesi, tuş takımı şifreli kilit, enkoderle LED parlaklığı (kesme), IR kumandayla LED, TM1637 sayaç, LED matris kayan kalp, MPU6050 su terazisi, Bluetooth ile LED, seri porttan komut; **IoT ve güç:** RFID kapı kilidi, SD karta veri kaydı, nRF24 ile iki kart arası kablosuz, L298N ile iki motor, gaz alarmı (MQ-2 + röle + fan), hava istasyonu (BMP280 + BH1750), DS3231 saat, 4 haneli sayaç.

**v1.14.0 ile gelen 25 proje:** *Analog devreler* — iki transistörlü flaşör (astable multivibratör), gecikmeli kapanan merdiven lambası, karanlıkta yanan lamba (LDR + transistör), dokunmatik anahtar (Darlington), sıcaklık alarmı (NTC + LM358), 555 ile motor hız kontrolü (PWM), koşan ışık (555 + CD4017), ayarlı güç kaynağı (LM317), su seviyesi uyarıcı. *Arduino oyun ve otomasyon* — RGB renk karıştırıcı, reaksiyon süresi oyunu, elektronik zar, LM35 + LCD termometre, otomatik bitki sulama, akıllı fan (DHT11 + MOSFET), TM1637 kronometre, ışık takip eden servo, Simon hafıza oyunu, mors kodu çalıcı. *ESP32 ve Pico* — dokunmatik lamba, nefes alan LED, RFID yoklama, OLED hava istasyonu, NeoPixel seviye göstergesi, step motor.

**v1.17.0 ile gelen 3 Wi-Fi projesi:** ESP32 web sunucuyla LED, ESP32 web termometre (DHT11), ESP32 MQTT ile uzaktan kontrol. Kart seçiliyken sağdaki **Wi-Fi** panelinin *Tarayıcı* sekmesi kartın sunduğu sayfayı açar (bağlantı, form ve `fetch` istekleri simülasyondaki karta gider; dış ağa çıkılmaz), *MQTT* sekmesi uygulama içi aracının mesajlarını gösterir ve konu yayınlamayı sağlar. Sanal ağ: `Arcyra-WiFi` / `arcyra123`.

**v1.19.0 ile gelen 3 robot projesi:** çizgi izleyen, engelden kaçan ve labirent çözen robot. Proje açılınca robot dünyası uygun pistle birlikte açılır.

**v1.20.0 ile gelen 23 proje:** mini sumo, denge robotu, Bluetooth kumandalı araba, joystick ile robot kol, ters kinematikle al-bırak, renk sensörüyle ayıklayan kol, küp kulesi yapan kol, çizgideki engeli dolaşan robot, koridorun ortasından giden PD robotu, lideri adaptif arayla izleyen konvoy robotu, enkoderle konum hesaplayan odometri robotu, yan sonarla boşluk ölçüp park eden robot, kaygan zeminde jiroskopla kare çizen robot, iki LDR ile ışığa giden Braitenberg aracı, tamponla çarp-dön ve spiral atan robot süpürge, enkoder + PI ile tepede sabit hız tutan robot, PID çizgi izleyen (5’li dizi), enkoderle 1 m + 90°, tarayan radarlı engelden kaçan, çizgi labirenti çözen, iki turda kısa yolu öğrenen; drone motoru itki test standı, ESC kalibrasyonu.

Yeni kütüphaneler: `MFRC522`, `RF24`, `RTClib` (`DateTime`), `SD` / `File`, `Adafruit_BMP280`, `BH1750` — gerçek karta yüklerken otomatik kurulur.

### Dersler

**Öğretici simülasyon:** 32 seviyede 199 detaylı ders — iki bölüm: **Temel kurs** (Seviye 1–13 ve 20–21, 114 ders) ve **🎓 Üniversite** (Seviye 14–19 ve 22–32, 85 ders; Kırıkkale Üniversitesi Elektrik-Elektronik Mühendisliği lisans öğretim planındaki derslere göre). Her ders dört bölümden oluşur:

- **📖 Konu:** üstte içindekiler şeridi ve tahmini okuma süresi; teori ve “neden böyle?” açıklamaları (üniversite derslerinde türetmeler), formüller, otomatik çizilen grafikler ve devre şekilleri, tablolar, “günlük hayatta / dikkat / sık yapılan hata” kutuları, etkileşimli hesap araçları. Her dersin anlatımı aynı iskeleti izler:
  - **Çözümlü örnekler** (ders başına en az 2, kolaydan zora): verilenler, numaralı çözüm adımları ve vurgulu sonuç; çözüm önce kendin denemen için gizlidir (“Çözümü göster”). Örneklerdeki sayılar elle yazılmaz, ders dosyasındaki sabitlerden hesaplanır ve testte doğrulanır; devreyle ilgili olanlar simülatörde de denenmiştir.
  - **Simülatör ile gerçek dünya farkı:** simülatörde modellenmeyen etkiler (ör. kapı gecikmesi, motor endüktansı, ADC dönüşüm süresi) açıkça belirtilir.
  - **Özet** (4–6 madde) ve **Kendini sına** (4–5 soru, “Cevabı göster”; puanlanmaz, sınavdan ayrıdır).
- **🔧 Uygulama:** tek tıkla kurulan başlangıç devresi; *kur/yap* adımları simülasyon tarafından otomatik kontrol edilir, *ölç* adımlarında değeri aletten okuyup yazarsın (simülasyondaki gerçek değerle ±%5 karşılaştırılır), ayrıca *hesapla*, *tahmin et* ve *gözlemle* adımları. Her adımdan sonra “🔎 Neden?” açıklaması.
- **❓ Sınav:** açıklamalı çoktan seçmeli sorular.
- **📝 Özet:** akılda kalması gerekenler ve “kendin dene” görevleri. İlerleme otomatik kaydedilir.

| Seviye | Dersler |
| --- | --- |
| 1 · Elektriğin temelleri | Elektrik nedir (yük, akım, gerilim) · açık/kapalı/kısa devre ve sigorta · multimetre kullanımı · direnç ve renk kodları · piller, seri/paralel ve iç direnç |
| 2 · Devre yasaları | Ohm yasası · seri devre ve KGY · paralel devre ve KAY · gerilim bölücü ve potansiyometre · karma devre çözümü · güç, enerji ve ısınma |
| 3 · Bileşenler | Breadboard · diyot · LED ve seri direnç · kondansatör (RC, τ) · bobin (RL) · sensörler (LDR, NTC, LM35) · anahtar çeşitleri ve vavien |
| 4 · Yarı iletkenler ve analog | Transistör anahtar · akım kazancı ve bölgeler · TIP120/MOSFET ile motor ve serbest geçiş diyotu · regülatörler (zener, 7805, LM317) · op-amp karşılaştırıcı · 555 zamanlayıcı |
| 5 · AC ve ölçüm | Sinüs, tepe ve RMS · osiloskop ve sinyal jeneratörü · trafo, doğrultma ve filtre · RC filtre ve Bode |
| 6 · Dijital ve mikrodenetleyici | Mantık kapıları · D flip-flop · 555 + CD4017 yürüyen ışık · Arduino Blink · buton ve pull-up · ADC · PWM · seri port · kesmeler · sensörle termometre/alarm · hata ayıklama · Raspberry Pi ile Python |
| 7 · Arduino ile programlama | Değişkenler ve taşma · if/else · for/while · fonksiyonlar · diziler · String ve seri komutlar · millis ile delay'siz çoklu görev · buton kenar algılama ve debounce · enum + switch durum makinesi · sensör ortalaması, map ve PWM · histerezisli termostat. Görevler kodun çıktısıyla otomatik kontrol edilir; “Çözümü göster / karta yükle”. |
| 8 · Sensörler ve modüller | HC-SR04 ultrasonik mesafe (pulseIn) · DHT11 ile LM35 (dijital/analog) · PIR + LDR akıllı lamba · I2C LCD 16×2 · servo darbe genişliği ve step motor adımları · röle modülü (aktif-LOW, flyback) |
| 9 · Haberleşme ve IoT | UART ve HC-05 Bluetooth (TX/RX çapraz, baud) · I2C adresleri (BMP280 + BH1750) · SPI ve RFID kapı kilidi · SD karta CSV kaydı ve RTC · nRF24 kablosuz iki kart, IoT katmanları |
| 10 · Güç elektroniği | mAh ve Li-ion CC/CV şarj (TP4056) · 7805 ile LM2596 verim ve ısı karşılaştırması · lojik seviyeli MOSFET ile 12 V fan · L298N H-köprü yön/hız · sigorta, ters polarite diyotu, akım ölçümü |
| 11 · Devre tasarımı | Gereksinimden prototipe tasarım döngüsü · datasheet okuma ve %50 güç payı · güç bütçesi ve pil ömrü · pull-up, dekuplaj, tolerans ve en kötü durum · malzeme listesi, dışa aktarma ve PCB kuralları |
| 12 · Mini projeler | Üç bölgeli park sensörü · akıllı ev ışığı (PIR + LDR + röle + 12 V lamba) · OLED ekranlı hava istasyonu (DHT11 + BMP280) · durum makineli hırsız alarmı (şifre, seri komut) |
| 13 · Lehim | Havya, alaşımlar, flux ve güvenlik · iyi eklem (ısıt → tel ver → çek) · soğuk eklem ve lehim köprüsü · ilk PCB kiti · pompa ve fitille sökme, kalkmış pedi jumper ile tamir |
| 20 · Robotik | Motor, tork ve robotun hızı (geri EMF, dişli, yumuşak kalkış) · enkoderle ölçülü sürüş (kesme, 1 m + 90°) · PID ile çizgi takibi (5’li dizi, S-viraj) · robot kol ileri/ters kinematik · denge robotu (tamamlayıcı filtre, PD) · sumo stratejisi (durum makinesi, μ·m·g). Uygulamalar robot dünyasında. |
| 21 · Drone | İtki ve pervane (itki standı, HX711) · motor KV, ESC kalibrasyonu ve LiPo C değeri · tasarım hesabı (T/W, askı gazı, uçuş süresi) · uçuş kartı ve PID ayarı · uçuş modları · otonom görev kodu. Drone atölyesinde. |

**🎓 Üniversite bölümü** — tam türetmeler, çözümlü örnekler ve “sık hata” kutuları; her derste simülasyon ölçümü teorik sonuçla karşılaştırılır. Her üniversite dersinin anlatımı ayrıca bir **Derinleşme** bölümü taşır (ders başına yaklaşık 1700–2900 kelime):

- ders kitabı düzeyinde ek konu: genel türetme, matris/fazör/Laplace biçimi, varsayımların sınırı, gerçek bileşenin ideal olmayan davranışı (ör. op-amp GBW ve slew, Early etkisi, ESR, kuantalama), tasarım bağıntıları;
- kodla üretilmiş en az bir yeni grafik ya da tablo ve **sınav düzeyinde 4. çözümlü örnek** (sonucu testte bağımsız bir hesapla doğrulanır);
- **🛠️ Tasarım problemi** (isterler, kısıtlar, ipucu) ve **📚 İleri okuma** (konunun standart ders kitaplarındaki karşılığı; yalnız kitap, yazar ve konu adı);
- özete bir madde, “Kendini sına”ya iki soru (en az 6 soru).


| Seviye | Dersler |
| --- | --- |
| 14 · Devre analizi | Düğüm gerilimleri · çevre akımları · süperpozisyon · Thevenin/Norton (V_açık ve I_kısa ile R_th) · maksimum güç aktarımı |
| 15 · Geçici hal | RC adım cevabı ve τ · RL ve bobin akımının sürekliliği · seri RLC, ω₀ ve ζ · az/kritik/aşırı sönüm · Laplace ile s-domeni çözüm |
| 16 · AC ve güç | Fazör ve empedans (osiloskopla faz farkı) · rezonans, Q ve bant genişliği · aktif/reaktif/görünür güç · güç faktörü düzeltme · trafo ile empedans uydurma, üç faz |
| 17 · Elektronik I | Diyot modelleri ve yük doğrusu · kırpıcı/kenetleyici · BJT gerilim bölücü kutuplama · ortak emetör küçük sinyal kazancı · MOSFET ortak kaynak ve g_m |
| 18 · Elektronik II | İdeal op-amp, evirici/evirmeyen ve doyma · toplayıcı ve fark yükselteci · integratör · Sallen–Key alçak geçiren · Schmitt tetikleyici ve relaksasyon osilatörü |
| 19 · Sayısal, güç, kontrol | Boole cebri ve Karnaugh haritası · 74HC74 ile ripple sayıcı (FSM) · buck dönüştürücü · boost dönüştürücü · Arduino ile P/PI geri besleme kontrolü |
| 22 · Devre Teorisi ve Ölçme Laboratuvarı | Ölçü aletinin yükleme etkisi (10 MΩ voltmetre, multimetrenin 10A jakı ve 400 mA sigortası) · Wheatstone köprüsü: sıfır ve sapma yöntemi (NTC) · Tolerans, en kötü durum ve belirsizlik yayılımı · Osiloskopla tepe, RMS, periyot ve faz ölçümü · İki kapılı devrede kazanç (dB), −3 dB ve yük etkisi |
| 23 · Lineer Sistem Teorisi | DZD sistem, dürtü/adım cevabı ve konvolüsyon · Fourier serisi: kare ve üçgenin temel bileşeni (4A/π, 8A/π²) · Transfer fonksiyonu, kutup–sıfır ve Bode (lag ağı) · İkinci derece sistem: ζ, rezonans tepesi (Q) ve aşım · Örnekleme teoremi ve örtüşme (Arduino ADC) |
| 24 · Elektromanyetik Alan ve Dalga Teorisi | Gauss yasası, kapasitans ve yük paylaşımı · Ampère yasası, solenoid endüktansı ve τ = L/R · Faraday yasası ve trafoda karşılıklı endüksiyon · Lorentz kuvveti, Hall etkisi ve röle histerezisi · Maxwell denklemleri, yer değiştirme akımı ve dalga boyu |
| 25 · Elektrik Makineleri | Trafo eşdeğer devresi, boşta deney ve verim · DC makinede zıt EMK, kalkış akımı ve yol verme · Hız–moment karakteristiği ve gerilimle hız kontrolü · PWM ve H-köprü ile sürme (V_ort = D·V) · Fırçasız motor + ESC, senkron hız ve kayma |
| 26 · Güç Elektroniği | Kontrolsüz doğrultucular (V_m/π, 2V_m/π, dalgalanma faktörü) · Kondansatör filtresi, ΔV ≈ I/(f·C) ve diyot tepe akımı · Tristörle faz kontrolü, V_ort = V_m(1 + cos α)/2π · Doğrusal regülatörde kayıp, verim ve ısıl tasarım (θ_JA, T_J) · H-köprü evirici: kare dalga RMS’i, harmonikler, I²·R_DS(on) |
| 27 · Kontrol Sistemleri | Blok diyagram, çevrim kazancı ve duyarlılık (op-amp) · Adım cevabından K ve τ tanılama · Kalıcı durum hatası, sistem tipi, P → PI · İkinci derece çevrim: ζ, aşım, tepe zamanı · Routh–Hurwitz, kazanç/faz payı, kritik kazançta salınım |
| 28 · Sayısal Elektronik | İkiye tümleyen, yarım/tam toplayıcı ve elde zinciri · NAND çoklayıcı, 2→4 kod çözücü, NAND evrenselliği · SR mandal, D flip-flop, kurulma/tutma ve yarı kararlılık · Kaydırmalı yazmaç, halka ve Johnson sayıcı · Senkron tasarım: durum tablosu → uyarma denklemleri (mod-3 sayıcı) |
| 29 · Devre Teorisi 2 | Bağımlı kaynak ve test kaynağı ile Thevenin · İki kapılı z, h, ABCD parametreleri ve kaskad · Üç faz: yıldız, √3 ve nötr akımı · Bağlaşımlı bobinler, M ve nokta kuralı · Bant durduran süzgeç tasarımı ve ölçekleme |
| 30 · Nümerik Analiz | Kök bulma: ikiye bölme ve Newton–Raphson (diyot çalışma noktası) · Gauss eleme ile düğüm gerilimleri · Yamuk ve Simpson kuralıyla ortalama/RMS · Euler ve RK4 ile RC devresi, kararlılık h < 2τ · En küçük kareler, interpolasyon, NTC kalibrasyonu ve hata analizi |
| 31 · Mikroişlemciler | G/Ç portları ve bit maskeleme (çıkış direnci, pull-up) · Zamanlayıcı/sayıcı: ön bölücü, CTC ve kaymasız periyot · Kesmeler, ISR kuralları ve sıçrama giderme · SAR ADC, LSB ve tam periyot ortalaması · UART çerçevesi, baud hatası ve eşlik |
| 32 · Haberleşme Teorisi | AM: taşıyıcı + yan bantlar, modülasyon indeksi, zarf dedektöründe RC seçimi · LC ile kanal seçimi: yüklü Q, komşu kanal bastırması, bant genişliği · PWM üretimi (üçgen + karşılaştırıcı) ve alçak geçirenle demodülasyon · OOK/FSK: tank + zarf dedektörü + karar devresi, gecikme ve bit hızı · SNR (dB), Shannon kapasitesi, histerezisle gürültü bağışıklığı, eşlik biti |

**Üniversite bölümü ↔ Kırıkkale Üniversitesi EEM dersleri:** Seviye 14–16 → Devre Teorisi 1–2 · Seviye 22 → Devre Teorisi ve Ölçme Laboratuvarı 1–2 · Seviye 17–18 → Elektronik 1–2 ve laboratuvarı · Seviye 19 → Sayısal Elektronik · Seviye 23 → Lineer Sistem Teorisi · Seviye 24 → Elektromanyetik Alan Teorisi, Elektromanyetik Dalga Teorisi · Seviye 25 → Elektrik Makineleri 1–2 ve laboratuvarı · Seviye 26 → Güç Elektroniği · Seviye 27 → Kontrol Sistemleri · Seviye 28 → Sayısal Elektronik ve laboratuvarı · Seviye 29 → Devre Teorisi 2 · Seviye 30 → Nümerik Analiz, Bilgisayar Programlama · Seviye 31 → Mikroişlemciler · Seviye 32 → Haberleşme. Simülatörün modellemediği konular (alan dağılımı, çekirdek doyması, jonksiyon sıcaklığı, anahtarlama kayıpları, asenkron/senkron makine, yazmaç düzeyi erişim, FM ve gerçek gürültü) derslerde yalnız teori ve el hesabı olarak yer alır ve dersin içinde belirtilir.

### Öğrenme araçları

- **🔎 Neden? paneli:** seçili parçanın davranışını o anki gerçek değerlerle formül formül açıklar (Ohm yasası, LED akımı ve önerilen direnç, kondansatörde Q, E ve bağlı dirençle τ, transistör bölgesi ve β, MOSFET Vgs, op-amp girişleri, 555 frekansını bağlı R1/R2/C’den bulur…); bağlantı noktalarında Kirchhoff akım toplamı; “Konuyu öğren” ilgili dersi açar.
- **🧮 Araçlar sekmesi:** renk kodu (iki yönlü), LED direnci, gerilim bölücü (hedef için R2), Ohm/güç çarkı, RC (dolma eğrisi), 555 (hedef frekans için R2), seri/paralel, pil ömrü ve ADC hesaplayıcıları; `4k7`, `100n` gibi girişler, E12/E24’e yuvarlama, sonucu tek tıkla seçili parçaya uygulama.
- **📖 Sözlük ve formül kartları:** 129 terim (tanım, birim, formül, örnek, ilgili ders); ders metinlerinde terimler otomatik bağlantı olur, tıklayınca açıklama baloncuğu; 29 formüllük yazdırılabilir kopya kâğıdı.
- **🎯 Tasarım görevleri:** 20 açık uçlu problem (LED’den 10 mA, 5 V’tan 3,3 V, yalnızca 100 Ω ile 150 Ω, 555 ile 1 Hz, karanlıkta yanan lamba, Arduino ile 12 V motor, yalnızca NAND ile XOR, 12 V’tan verimli 5 V, MOSFET ile fan, kodla çarpışma uyarısı, sınırlı servo, pil bütçesi, ters pile dayanıklı devre, on kusursuz eklem, 555 kitini lehimle, arızalı kartı onar…). Program devrenin kopyasında test tezgâhı kurar (ışığı değiştirir, anahtarlara basar, potu çevirir) ve 1–3 yıldız verir.
- **🧭 Rehberli kurulum:** her hazır projeyi adım adım kendin kur; sıradaki parça sahnede yarı saydam hayalet olarak, bağlanacak uçlar yanıp sönen noktalar olarak gösterilir; doğru yerleştirme otomatik algılanır.
- **📝 Seviye sınavları, 🏅 rozetler ve 📜 sertifika:** her seviyede rastgele 10 soruluk sınav (%70 geçer), 24 rozet, beceri haritası ve ada özel yazdırılabilir başarı sertifikası.

### 🔥 Lehim simülatörü

Sol raydaki **Havya** aracı (kısayol **5**) ile delikli pertinaks, şeritli pertinaks ve hazır PCB kitleri üzerinde 3B yakın planda lehim yapılır.

- **Basılı tutarak ısıt, tel ver:** pede ya da bacağa basılı tutunca ped ve bacak, uç sıcaklığına doğru gerçekçi bir ısı modeliyle ısınır; lehim teli **S** tuşu, sağ tık, ikinci parmak ya da istasyondaki büyük **Tel ver** düğmesiyle verilir.
- **Eklem fiziği:** alaşımın erime noktası (Sn63Pb37 183 °C, SAC305 217 °C), ped/bacak sıcaklığı, lehim hacmi, flux ve oksitlenme izlenir. Her eklem **iyi / az / fazla / köprü / soğuk / kalkmış ped** olarak değerlendirilir ve 3B modeli buna göre değişir (parlak volkan, mat topak, iki pedi birleştiren damla, kararmış halka…). Isıya duyarlı parçalar (LED, entegre, transistör) uzun ısıtmada zarar görür.
- **Lehimlenen devre gerçekten çalışır:** bacak ya da kablo ucu pede yalnız iyi bir eklemle bağlanır; soğuk eklem açık devre, köprü kısa devre olur, kalkmış ped izden kopar.
- **Lehim istasyonu kartı:** uç sıcaklığı (200–450 °C, ısınma süresiyle), alaşım ve uç tipi, canlı ped/bacak sıcaklık ve lehim hacmi çubukları, son eklemin “neden ve nasıl düzelir” incelemesi, kart özeti; ilk kullanımda güvenlik uyarıları.
- **Sökme ve tamir:** pompa, fitil, flux kalemi ve şerit kesici; lehimli parça sökülmeden taşınamaz; kalkmış ped jumper kabloyla onarılır.
- **İçerik:** Seviye 13 “Lehim” (6 ders; son ders PCB tasarımı), “Lehim atölyesi” projeleri (ilk eklemler, şeritli pertinaksta LED, LED / 555 flaşör / transistörlü anahtar PCB kitleri, arızalı kart) ve üç lehim görevi.
- **Android / dokunmatik:** istasyon yatay düzende sağ panele yerleşir; sahnenin sol altında başparmakla basılı tutulan büyük **Tel ver** düğmesi çıkar (bir parmak pedi ısıtır, diğer başparmak tel verir). Yardım ve durum metinleri dokunmatiğe göredir: klavye (S) ve sağ tık ipuçları yalnız bilgisayarda görünür.

### 📈 Veri analizi ve grafik çizici

Araçlar panelinden ya da komut paletinden (Ctrl+K → "Veri analizi") açılır.

- **Değer taraması:** bir parçanın sayısal değerini (pil gerilimi, direnç, potansiyometre konumu…) başlangıçtan bitişe adım adım değiştirir, her adımda devrenin oturmasını bekleyip seçili büyüklükleri ölçer. Logaritmik adım seçeneği vardır; tarama bitince değer eski hâline döner.
- **Zamanla kayıt:** simülasyon çalışırken seçili gerilim / akım / güç / pin gerilimlerini 0,05–1 s aralıkla kaydeder (ör. kondansatörün dolma eğrisi).
- **Elle ölçüm:** devrede bir şeyi değiştirip "Ölçüm ekle" ile o anki değerleri tabloya yazar.
- **Grafik:** X ekseni ve bir ya da birkaç Y serisi seçilir; eğri uydurma (doğrusal, ikinci derece, üstel) denklemi ve R² değerini gösterir, birimlere göre yorum yapar: V–A doğrusunda **R = 1/eğim**, V–W parabolünde **R**, zamana karşı üstel azalmada **τ = −1/k**.
- **Tablo:** en küçük / en büyük / ortalama satırları ile; **CSV** (Türkçe Excel uyumlu), panoya kopyala ve **PNG** grafik dışa aktarma.

### Etkileşim

- Kamerayı döndür / kaydır / yakınlaştır; parçaları sürükle, `R` ile döndür, `Del` ile sil.
- **Kablo** aracıyla uçlar, breadboard delikleri ve kart pinleri arasında kablo çek; kablo rengini seç. Her kablo ucunda kablo renginde bir **konektör başlığı** pinin üstünde durur (hangi pine gittiği renginden okunur); yan yana pinlere giden kablolar ayrı **şeritlerden** (farklı yükseklik ve kaydırma) geçer, üst üste binmez. Kablonun üzerine gelince ya da seçince iki ucunda **pin adı etiketi** çıkar (ör. *UNO1 13*, *BB1 a12*).
- Butona basılı tut, anahtara iki kez tıkla, potansiyometre / LDR / sıcaklık kaydırıcılarıyla oyna.
- `Ctrl+S` / `Ctrl+O` ile devreyi `.devre` dosyasına kaydet / aç; çalışma her 10 saniyede otomatik kaydedilir.
- `Ctrl+Z` / `Ctrl+Y` geri al / yinele, `Ctrl+C` / `Ctrl+V` / `Ctrl+D` kopyala / yapıştır / çoğalt.
- **Çoklu seçim:** `Shift`+tık ile parça ekle/çıkar, `Shift`+boş alanda sürükle ile kutu seçimi; grup birlikte taşınır, döndürülür, çoğaltılır, silinir.
- **Kabloyu düzenle:** kabloyu seç →
  - **yeşil uç tutamaklarını** sürükleyip başka bir pine ya da breadboard deliğine bırak (kablo oraya bağlanır, boyu değişir);
  - kabloyu **gövdesinden sürükle** (güzergâhı taşınır);
  - paneldeki **Yükseklik** kaydırıcısıyla ne kadar yukarıdan geçeceğini ayarla; **Uzunluk** mm / cm olarak görünür.
  - Hepsi geri alınabilir ve dosyaya kaydedilir.
- **Kablo büküm noktaları:** kabloya çift tıkla, mavi tutamakları sürükle, `Del` ile sil.
- **Not kartı:** devreye açıklama yazmak için (Montaj kategorisi).
- **📐 Şema** (veya `Tab`): devrenin 2B şematik çizimi. **📷**: ekran görüntüsü.
- **⇪ Dışa aktar:** şemayı SVG veya PDF (malzeme listesiyle) olarak, devreyi **SPICE netlist** (`.cir`, LTspice/ngspice) olarak kaydet.
- **Malzeme listesi:** tahmini TL fiyatlarıyla (düzenlenebilir) toplam maliyet; kopyala veya CSV olarak kaydet.
- **⌘ Komut paleti (`Ctrl+K`):** komutları, panelleri, 57 projeyi ve tüm parçaları yazarak bul (Türkçe karakter duyarsız: “isik” → “Işık”), `Enter` ile çalıştır.
- **🌓 Açık / koyu tema** ve **TR / EN** arayüz dili (tercihler hatırlanır). İngilizce modda simülasyon uyarılarının ve kod hata iletilerinin bir kısmı Türkçe kalabilir.

### 🛡 Güvenlik modu

Üst çubuktaki kalkan simgesiyle açılır (varsayılan açık). Devre çalışırken gerçek hayatta tehlikeli olacak durumlar canlı olarak işaretlenir: şebeke / yüksek gerilim, kısa devre, Li-ion pil, ters ya da aşırı gerilimli kondansatör, yüklü kondansatör, dirençsiz LED, aşırı ısınan parça, bobinde geri EMK diyodu eksikliği, Arduino pininden aşırı akım, 3,3 V modülü 5 V ile beslemek. Her uyarıda **“Gerçekte ne olur”** ve **“Nasıl önlenir”** yazar; sahnede ⛔ / ⚠ rozetleri çıkar, karta tıklayınca ilgili parça seçilir.

### 📱 Telefon sensörleri

Bir sensör parçasını seçip **“Telefonun sensörünü kullan”** deyince gerçek sensör devreye bağlanır:

| Telefon | Devredeki parça |
| --- | --- |
| Eğim (ivmeölçer) | MPU6050, eğim anahtarı, joystick |
| Sallama | SW-420 titreşim sensörü |
| Mikrofon (ses düzeyi) | Ses sensörü (KY-038) |
| Ön kamera (ortam ışığı) | LDR, fototransistör, BH1750 |
| Pusula | QMC5883L |
| Konum | NEO-6M GPS (NMEA olarak karta gider) |
| Ekrana dokunma | Dokunmatik sensör (TTP223) |

Araçlar sekmesinde tüm kaynaklar canlı değerleriyle görünür. Kamera görüntüsü ve ses **kaydedilmez** (yalnız ortalama parlaklık ve ses düzeyi okunur), konum cihazdan çıkmaz. Mikrofon, kamera ve konum bilgisayarda da çalışır; eğim ve pusula telefon/tablet ister. Hazır projeler: alkışla LED, eğimle servo, dijital pusula, GPS konum, sallayınca alarm.

### 🎨 Görüntü kalitesi

**Otomatik / Yüksek / Dengeli / Pil tasarrufu** (ayarlar ya da `Ctrl+K`). Otomatik (varsayılan) ekran kartına göre başlar, kare hızı düşünce kademe indirir, düzelince geri çıkar; telefon ve tablet de Yüksek'e çıkabilir.

![Stüdyo ışığında tezgâh](gorsel-kalite-4.png)

- **Stüdyo ışığı:** tezgâh bir ürün fotoğrafı stüdyosu gibi aydınlatılır (büyük ışık kutusu, tepe şeritleri, kenar ışığı); yansımalar bu düzenden gelir, gölge devrenin sınırlarına oturtulur, renkleri solduran ton eşleme yerine ürün renklerini koruyan eğri kullanılır.
- **Yüzey kütüphanesi:** 189 parçanın her yüzeyi 36 malzeme sınıfından birini taşır (kalay, altın, bakır, lehim, entegre epoksisi, ABS, kauçuk, FR4, lehim maskesi, cam, LED epoksisi…). Her sınıfın kendi mikro dokusu vardır (kalıp matlığı, fırça izi, kaplama, cam elyaf örgüsü, gözenek); doku parçanın boyundan bağımsız, milimetre ölçeğinde döşenir.
- **Kartlar:** baskı devrelerde pedler gerçek metal, maske cilalı, serigrafi mat; yazı ve baskılar ışıkla birlikte aydınlanıp kararır, ekranlar camın altından ışır.
- **Pahlı kenarlar:** bacaklar, pinler ve gövdeler keskin kutu yerine pah kırılmış; kenarlarda ışık çizgisi oluşur.
- **Yüksek:** temas gölgesi (parça–tahta arası), LED ışıması ve çoklu örnekleme. **Dengeli:** aynı malzemeler tek örnekli dokuyla, son işleme yok. **Pil tasarrufu:** gölge ve yansıma kapalı; metaller yine de kararmaz.
- **Robot ve drone:** atölyenin kendi pencere/tavan ışıkları ve fizik tabanlı gök yansımaya pişirilir (Yüksek).

Ölçüm (yazılım çizicide, bu turdan önceki sürüme göre kare maliyeti): Dengeli +%9, Pil tasarrufu −%6, Yüksek +%63 (son işleme dahil). Gerçek telefon ve tablette kare hızı cihaza göre değişir; Otomatik kip buna göre kademe seçer.

### Gerçek dünyaya köprü

- **🔌 Gerçek Arduino’ya yükleme:** Arduino Uno/Nano’yu seçip “Gerçek karta yükle”ye bas. Simülasyondaki kod gerçek derleyiciyle (arduino-cli) derlenir ve USB’deki karta yüklenir; ardından gerçek kartın seri monitörü aynı pencerede açılır. Derleyici ve Arduino AVR paketi **ilk kullanımda bir kez indirilir** (~100 MB, uygulamanın kendi klasörüne; bilgisayarda Arduino IDE 2 varsa onun derleyicisi kullanılır). Servo, LCD, DHT, NeoPixel, OLED gibi kütüphaneler otomatik kurulur, eksik `#include` satırları eklenir, derleme hataları simülatördeki satır numaralarıyla gösterilir. Tarayıcı sürümünde kod `.ino` olarak indirilir.
- **📷 Fotoğraftan devre kurma:** Projeler sekmesinde “Kendi devreni fotoğraftan kur”.
  - *Otomatik:* kendi Anthropic API anahtarınla fotoğraf Claude’a gönderilir; parçalar, değerleri (direnç renk bantları), breadboard delikleri ve kablolar tanınır. Anahtar bilgisayarda şifreli saklanır; kullanım ücreti fotoğraf başına birkaç kuruştur.
  - *Yarı otomatik (internetsiz):* breadboard’un dört köşe deliğine tıklayarak fotoğrafı hizala, sonra her bacağı ve kabloyu 📍 ile fotoğraf üzerinde tıklayarak deliklere ata.
  - Sonuç tabloda düzeltilir ve “Devreyi kur” ile simülasyona aktarılır: uygun parçalar breadboard’a tam yerine takılır, takılamayanlar kenara konup kablolanır.

## Arayüz (v1.4 stüdyo tasarımı)

Koyu kömür tonları ve turuncu vurgu; her bölüm ayrı, yuvarlak köşeli bir kart. *(Bu bölüm ilk stüdyo tasarımını anlatır; bugünkü düzen için bkz. [Arayüz yenilemesi](#arayüz-yenilemesi).)*

- **Üst çubuk:** proje menüsü (Yeni, Aç, Kaydet, Yeniden adlandır, Hazır projeler, Fotoğraftan kur), geri al/yinele, **Düzenle | Simüle Et** kipi, turuncu **▶ Çalıştır** + hız + sıfırla, komut paleti, kaydet, ⚙ ayarlar (tema, dil, görüntü kalitesi, akım/etiket/gerilim/ses, güvenlik modu, dışa aktarma, ekran görüntüsü) ve ? yardım.
- **Sol ray (isimli):** paneller (Parçalar, Projeler, Dersler, Araçlar, Oluştur; dokununca yandan çekmece açılır) ve çizim araçları (Seç, Alan, Kablo, Ölç, Döndür, Not, Sil).
- **Projeler paneli:** 65 proje; arama (Türkçe karakter duyarsız), zorluk (Kolay/Orta/İleri) ve kart (Arduino, Raspberry Pi, Pico, kartsız) filtreleri, ★ favoriler, son açılanlar, **Projelerim** (mevcut devreyi bu cihaza kaydet, tek tıkla aç). Her projenin küçük resimli kartı, kısa açıklaması, parça sayısı ve ⓘ ayrıntısında öğrenilecekler, malzeme listesi ve ilgili ders bağlantısı var. Yeni: üç bölgeli park sensörü, akıllı ev ışığı, OLED hava istasyonu, hırsız alarmı, TP4056 şarj, 7805/buck karşılaştırması, MOSFET ile fan, sigorta ve ters polarite koruması.
- **Dersler ekranı:** ilerleme halkası ve “Devam et” düğmesi, açılır seviye kartları (seviye başına ilerleme çubuğu), numaralı ders kartları (parça çipleri, “Sıradaki” işareti), ders sayfasında seviye renginde başlık şeridi ve ilerleme çubuğu, ders bitince kutlama kartı.
- **Alan seçimi (toplu seçim):** *Alan* aracıyla (kısayol 4) fareyle ya da parmakla sürükleyerek kutu çiz; içindeki parçalar seçilir. Dokunarak parça ekle/çıkar, Shift/Ctrl ile mevcut seçime ekle. Seçim çubuğundan *Tümünü seç* (Ctrl+A), *Döndür* ve *Sil*; Ctrl+Z ile geri alınır.
- **Sahne kartı:** 3B | Şema geçişi; görünümü sığdır, seçiliye odaklan, uzaklaş/yakınlaş, tam ekran.
- **Sağ sütun:** *Kod · main.ino* kartı (renklendirilmiş kod, hata satırı, Düzenle/Yükle) ve *Canlı Ölçümler* (pin ya da parça kanalı, 2 sn'lik dalga grafiği, gerilim/akım/frekans); altında seçili parça, analiz ve malzeme listesi.
- **Alt “Parça ekle” şeridi:** arama + gerçek 3B modelden çizilmiş küçük resimli parça kartları (tıkla: ekle, sürükle: istediğin yere bırak; son kullanılanlar başta).
- **Tablet:** ray isimli kalır, sağ sütun sekmeli (Kod | Ölçüm | Özellikler | Analiz), paneller sahnenin üstüne kayar. **Telefon:** alt gezinme çubuğu, sahnenin üstünde isimli araç çipleri, turuncu Çalıştır düğmesi, alttan kayan sayfalar.
- **Buzzer sesi (v1.11.6):** buzzer ve hoparlör çalışırken gerçekten öter. Arduino/Pico `tone()` notaları doğru frekansta çalar (melodi projesi duyulur), aktif buzzer ~2,3 kHz bip verir; ses piezo tınısına yakın (kare dalga + rezonans süzgeci). Öterken buzzer'ın üstünden ses halkaları yayılır. ⚙ ayarlarda **Ses** aç/kapa ve **Buzzer ses seviyesi** kaydırıcısı var. Android'de tarayıcı kuralı gereği ses ilk dokunuştan sonra açılır.
- **LED ışıması (v1.12.2):** yanan LED'in kubbesi doygun renkte parlar, içinde parlak bir çekirdek ve çevresinde renkli bir hâle oluşur; LED altındaki breadboard'a ve yakın parçalara kendi renginde ışık vurur. Sönük LED grimsi ve mat görünür, bir bakışta ayırt edilir. Parlaklık akıma göre gözün algısına uygun bir eğriyle artar: 1 mA'de bile açıkça yanar, ~20 mA'de tam parlaklığa ulaşır. RGB LED ve 7 segment gösterge de daha belirgin.
- **Ampul ışıması (v1.12.3):** yanan ampulün flamanı ve camı parlar, çevresinde sıcak bir hâle oluşur ve etrafını geniş, sıcak bir ışıkla aydınlatır. Renk güce göre değişir: düşük güçte flaman turuncu-kızıl ve sönük kızarır, anma gücünde sıcak beyaz parlar, aşırı güçte hâle büyür. Sönük ampul şeffaf ve gri görünür.
- **Birden çok butona aynı anda basma:** dokunmatik ekranda her parmak ayrı bir butonu basılı tutar; kalkan parmağın butonu bırakılır. Simülasyon çalışırken butonu uzun tutmak menü açmaz, buton basılı kalır. Fareyle: bir butona **çift tıklamak** onu basılı kilitler (tek tıkla bırakılır), sonra ötekine basılır.
- **Sağ tık menüsü (v1.11.8):** bir parçaya sağ tıkla (Android'de parmakla yarım saniye basılı tut): Özellikler, Döndür, Kopyala, Çoğalt, Odakla, Teknik bilgi kartı, Sil; anahtarda *Aç/Kapat*, Arduino/Pico kartında *Kodu düzenle*. Kablo menüsünde renk paleti, *Düz çek* ve *Sil*; çoklu seçimde grubu döndür/kopyala/sil; boşlukta *Buraya not ekle*, *Yapıştır*, *Tümünü seç*, *Görünümü sığdır*. Sağ tıkla sürükleyerek görünümü kaydırmak eskisi gibi çalışır (menü açılmaz). Esc ya da dışarı tıklamak menüyü kapatır.
- **Etiketler düğmesi:** sahnenin üst araç çubuğunda (Android'de üst çubukta, ⋮ yanında) parça etiketlerini tek dokunuşla gizle/göster; klavyede **L**. Seçim hatırlanır.
- **Not kartı (v1.11.7):** yazdıkça karttaki metin anında güncellenir (karakter sayacıyla). **15 kağıt rengi** (sarı, turuncu, şeftali, pembe, kırmızı, mor, lavanta, mavi, turkuaz, yeşil, nane, beyaz, gri, karatahta, kraft) ve **9 yazı rengi** (Otomatik: kağıda göre koyu/açık) renk paletinden seçilir. Yazı boyutu (otomatik sığdır / küçük / orta / büyük), kart boyu (küçük / orta / büyük / geniş), hizalama ve kalın yazı ayarlanır. Uzun notlar karta sığacak şekilde küçülür, kart daha büyük ve dik durur, üstüne parça etiketi binmez. Şema görünümü de not renklerini gösterir.
- **Renkler (v1.10):** lacivert zemin ve mor (indigo) vurgu; açık temada lavanta zemin. Masaüstü, tablet ve Android aynı tonları kullanır.
- **Android:** yalnız **yatay** çalışır (ekran dikeye dönmez). Üst çubukta proje adı ve çalışma noktası, ortada **3B / Şema / Kod**, sağda büyük **▶ Başlat** ve **⋮** menüsü (komut paleti, kaydet, yinele, sığdır, odakla, sıfırla, ayarlar, yardım); solda büyük araç düğmeleri (**Seç, Kablo, Döndür, Ölç, Havya, Geri Al, Alan, Sil, Not**; kısa ekranda iki sütun, hepsi görünür); ortada sahne kartı, sağ üstte **görünüm küpü** (yüze dokun: üstten / önden / yandan bak), sağ altta + / −; sağda **Parçalar / Ölçümler** paneli (arama, 3B küçük resimli kartlar ve ＋, *Tüm parçalar*; parça seçilince Ölçümler sekmesine geçer); altta durum çubuğu (● Hazır / Çalışıyor, parça sayısı) ve **sekmeler: Parçalar · Projeler · Dersler · Araçlar · Oluştur** (açık sekme vurgulanır; yeniden dokununca kapanır). Sekmeler soldan kayan yan sayfada açılır; geri tuşu kapatır. Material Design 3 bileşenleri (Roboto Flex, tonal yüzeyler, dokunma dalgası) korunur.

## Windows programı (.exe)

Arcyra, Windows için masaüstü programıdır (Electron). İki dosya üretilir:

| Dosya | Açıklama |
| --- | --- |
| `Arcyra-<sürüm>-portable.exe` | Kurulum gerektirmez; çift tıklayıp çalıştırın. |
| `Arcyra-<sürüm>-kurulum.exe` | Kurulum sihirbazı; masaüstü ve Başlat menüsü kısayolu oluşturur. |

**Hazır exe'yi almak:** GitHub'da **Actions → "Windows .exe derle"** çalışmasının sonundaki *Arcyra-windows* dosyasını indirin. `v1.0.0` gibi bir etiket gönderildiğinde exe'ler **Releases** sayfasına da eklenir.

> Exe dijital olarak imzalı olmadığı için Windows SmartScreen "Windows bilgisayarınızı korudu" uyarısı gösterebilir: **Ek bilgi → Yine de çalıştır**.

**🔄 Otomatik güncelleme (v1.2.0'dan itibaren):**
- *Kurulum sürümü:* program açılışta ve 6 saatte bir GitHub Releases'ı denetler, yeni sürümü arka planda indirir; üst çubukta “vX hazır — yeniden başlat” çıkar (tıklamazsan program kapanırken kurulur). Menü: **Yardım → Güncellemeleri denetle** ya da `Ctrl+K` → “Güncellemeleri denetle”.
- *Taşınabilir sürüm* kendi dosyasını değiştiremez: yeni sürüm varsa üst çubukta “Yeni sürüm vX” düğmesi çıkar, tıklayınca yeni exe indirilir.
- 1.1.0 ve öncesinde güncelleyici yoktu: 1.2.0 kurulumunu bir kez elle kurmak gerekir, sonrası otomatiktir.
- Yeni sürüm yayınlamak için (geliştirici): `package.json` sürümünü artır, `git tag v1.2.1 && git push origin v1.2.1`. CI exe'leri, `latest.yml` ve `.blockmap` dosyalarını Releases'a yükler.

**Masaüstü özellikleri:** `Ctrl+S` ile devreyi `.devre` dosyasına kaydetme, `Ctrl+O` ile açma, `F11` tam ekran ve Türkçe menü.

## Mobil uygulama (Android / iOS)

Aynı kod [Capacitor](https://capacitorjs.com) ile telefona ve tablete taşınır: simülatör, 3B sahne, dersler, projeler, kod düzenleyici ve fotoğraftan devre kurma mobilde de çalışır.

- **Android düzeni:** uygulama yalnız yatay açılır (sensorLandscape); düzen yukarıdaki *Android* maddesindeki gibidir. Tarayıcıda önizleme: adres sonuna `?md3` ekle. (Dikey telefon düzeni yalnız dar tarayıcı pencerelerinde kullanılır.)
- **Dokunmatik:** tek parmakla parçayı sürükle ya da sahneyi döndür, iki parmakla yakınlaştır/kaydır, anahtara iki kez dokun. Android geri tuşu açık pencereyi/paneli kapatır.
- **Dosyalar:** “Kaydet” ve dışa aktarmalar sistemin paylaş menüsüyle (Dosyalar, Drive, WhatsApp…) gönderilir; “Aç” dosya seçiciyi açar. Şema PDF'i yerine yazdırılabilir HTML paylaşılır.
- **Fotoğraftan kur:** kamera ya da galeriden fotoğraf seçilir; otomatik tanıma kendi Anthropic API anahtarınla çalışır (anahtar cihazda uygulamanın ayarlarında saklanır).
- **Telefon sensörleri:** eğim, sallama, pusula, mikrofon, kamera ışığı, konum ve dokunma devreye bağlanır (izinler ilk kullanımda sorulur).
- **Mobilde olmayanlar:** gerçek Arduino'ya USB ile yükleme (yerine `.ino` dosyası paylaşılır) ve otomatik güncelleme (mağaza/yeni APK ile güncellenir).

**Android APK:** GitHub'da **Actions → "Mobil derle"** çalışmasındaki *Arcyra-android* dosyasını indir, telefonda aç (“Bilinmeyen kaynaklardan yüklemeye izin ver” gerekebilir). Yeni APK eskisinin üzerine kurulur; veriler korunur.

> Kalıcı yayın imzası için GitHub → Settings → Secrets'a `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` eklenince CI imzalı sürüm APK'sı üretir (Play Store'a da bu anahtarla yüklenir). Eklenmezse test APK'sı üretilir.

**iOS:** şimdilik kullanılmıyor; iOS projesi depoda duruyor ama otomatik derlenmiyor. Gerekirse GitHub → Actions → “Mobil derle (Android APK)” → *Run workflow* ile simülatör için imzasız derlenebilir. Gerçek iPhone için Apple Developer hesabı gerekir.

**Yerelde:** `npm run mobile:sync` (web derlemesi + yerel projelere aktarım), ardından `npx cap open android` (Android Studio) veya `npx cap open ios` (Xcode, yalnız macOS).

## Geliştirme

```bash
npm install
npm start              # derleyip masaüstü penceresinde açar
npm run dev:desktop    # canlı yenilemeli geliştirme (Vite + Electron)
npm test               # devre çözücü testleri
npm run dist:win       # Windows exe'lerini release/ klasörüne üretir (Windows'ta veya Wine ile)
npm run dist:win:nowine  # Wine olmadan Linux'ta derleme (exe dosya ikonu varsayılan kalır)
```

`npm run dev` ile tarayıcıda da çalışır; kaydet/aç düğmeleri yalnızca masaüstü sürümde görünür.

## Proje yapısı

| Dosya | Görev |
| --- | --- |
| `src/circuit.js` | Devre modeli, kaydet/aç, formdan devre üretme |
| `src/sim/` | Derleyici (union-find), MNA + Newton-Raphson çözücü, zaman adımlı simülasyon |
| `src/parts/` | Parça tanımları (elektriksel modeller, terminaller, özellik şemaları) |
| `src/mcu/` | Kart pin haritaları, Arduino C ve Python ayrıştırıcıları/yorumlayıcıları, modül kütüphaneleri, örnek programlar |
| `src/models/` | Parçaların prosedürel 3B modelleri |
| `src/presets.js` | Breadboard üzerinde hazır projeler |
| `src/presets-extra.js` | v1.14.0 projeleri (analog, Arduino oyun/otomasyon, ESP32/Pico) |
| `src/devices/catalog.js`, `src/ui/devices-panel.js` | Cihazlar kataloğu (prensip, blok şeması, parçalar, sadeleştirilmiş devreler) ve paneli |
| `src/projects.js`, `src/ui/projects-panel.js` | Proje kataloğu (zorluk, açıklama, ilgili ders, malzeme listesi), derslerden türetilen projeler; Projeler paneli (arama, filtre, favoriler, Projelerim) |
| `src/safety.js` | Güvenlik modu: tehlike analizi |
| `src/sensors/map.js`, `src/ui/phone-sensors.js` | Telefon sensörü dönüşümleri (eğim, dB, lüks, NMEA) ve sensör yöneticisi |
| `src/render-quality.js` | Görüntü kalitesi seviyeleri |
| `src/handbook/` | Elektrikçinin El Kitabı: bölüm listesi, bölüm içerikleri (`ch-*.js`), tesisat şeması çizim yardımcıları |
| `src/repair/` | Tamir Atölyesi: arıza listesi, anlatımlar (`f-*.js`), 3B tezgâh kartları (`boards.js`) ve adım senaryoları (`scenes.js`); tezgâh `src/ui/repair-sim.js`, panel `src/ui/repair-panel.js` |
| `src/schematic/` | Mühendislik şeması: semboller (IEC/ANSI), yerleşim ve yönlendirme, SVG çizimi, çerçeve ve antet |
| `src/ui/` | Malzeme kütüphanesi, kod düzenleyici, komut paleti, ses, 2B şema, osiloskop/seri çizici, dersler, geri al, Bode, arıza oyunu |
| `src/styles.css`, `src/styles-md3.css`, `src/fonts.css` | Stüdyo tasarım tokenları (açık/koyu, mor), masaüstü/tablet/telefon düzenleri, Android Material 3; gömülü Inter, Roboto Flex ve JetBrains Mono |
| `src/ui/live-meter.js`, `src/ui/meter-math.js` | Canlı Ölçümler kartı (kanal, grafik, frekans) |
| `src/ui/parts-strip.js`, `src/ui/part-thumbs.js` | Alt parça şeridi ve 3B küçük resimler |
| `src/export/spice.js` | SPICE netlist dışa aktarma |
| `src/analysis/` | Çalışma noktası, AC/gürültü, geçici hal, Monte Carlo, en kötü durum, zorlanma, ERC, ngspice karşılaştırması |
| `src/export/kicad.js`, `report.js`, `data-export.js` | KiCad projesi, PDF/Word raporu, CSV/MATLAB/Python verisi |
| `src/ui/chart-print.js`, `chart-sources.js` | Grafik yazdırma penceresi; ölçüm ekranlarındaki verinin grafiğe çevrilmesi |
| `src/ui/eng-lab.js`, `plot-xy.js` | Mühendislik analizi penceresi ve grafikleri |
| `electron/ngspice.cjs` | Kurulu ngspice'ı güvenli çalıştırma |
| `src/i18n.js` | Türkçe / İngilizce arayüz |
| `src/solder/`, `src/parts/protoboard.js`, `src/models/protoboard.js`, `src/ui/solder-station.js` | Lehim simülatörü: eklem fiziği, kart yardımcıları, PCB kitleri, havya kipi, istasyon kartı, kart ve eklem modelleri |
| `src/lessons/` | Ders içerikleri (seviye 1–32; 14–19 ve 22–32 üniversite bölümü), sınavlar, tasarım görevleri ve ders yazım araçları (devre kurucu, grafik/şekil çizici). `lN.js` dersin iskeletidir (adımlar, sınav, kurulum); `lN.theory.js` konu anlatımıdır ve ders ilk açıldığında ayrı bir parça olarak yüklenir (`loadTheory`), böylece açılış paketi küçük kalır |
| `src/scene.js` | Sahne, kamera, akım animasyonu, fare etkileşimi |
| `src/main.js` | Form, paneller, araç çubuğu, kaydet/aç |
| `electron/main.cjs` | Masaüstü penceresi, Türkçe menü, dosya diyalogları |
| `electron/preload.cjs` | Arayüze güvenli kaydet/aç, güncelleme, Arduino ve görüntü tanıma API'leri |
| `src/platform/mobile.js`, `src/ui/mobile-layout.js` | Mobil platform katmanı (paylaş, dosya seçici, geri tuşu, durum çubuğu) ve telefon düzeni |
| `android/`, `ios/`, `capacitor.config.json`, `assets/` | Capacitor yerel projeleri ve simge/açılış ekranı kaynakları |
| `electron/updater.cjs` | Otomatik güncelleme (kurulum: electron-updater; taşınabilir: sürüm bildirimi) |
| `tests/` | Çözücü, parça fiziği, yorumlayıcı ve hazır proje testleri (`node --test`) |
