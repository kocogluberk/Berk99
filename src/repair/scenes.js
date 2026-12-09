// Tamir tezgâhı senaryoları: her arıza için 3B tezgâhta oynatılan adımlar.
// Adım alanları (hepsi isteğe bağlı, t ve d hariç):
//   t: başlık, d: açıklama
//   cam: 'all' | parça kimliği | { at: kimlik ya da [x,y,z], dist, dir: [x,y,z] }
//   mark: [kimlik, ...]           vurgulanan parçalar (halka + etiket)
//   meter: { mode, a, b, read }   multimetre kipi, kırmızı/siyah prob ucu (kimlik ya da 'Kimlik.pin'), ekrandaki değer; null → problar kenarda
//   tool: { kind, at }            el aleti: iron | pump | wick | flux | tweezers | hotair | brush | discharge | magnifier | screwdriver | syringe | cutter | spray | charger
//   set: { kimlik: durum }        parçanın görünümü: ok | removed | new | arızaya özgü (blown, bulged, short, burnt, cracked, loose, welded, worn, broken, cut, low, dark, dusty, dry, stuck, dirty, jumper, …)
//   power: true|false             cihaza enerji verildi mi (kalıcı; sonraki adımlar devralır)
//   run: true|false               cihaz çalışıyor mu (LED yanar, motor/fan döner) — power ile birlikte
//   thermal: { at, temp } | null  termal kamera görünümü (sıcak nokta)
//   warn: true                    güvenlik adımı (kırmızı vurgu)
// Kimlikler boards.js'deki parçalardır.


export const SCENES = {
  // ------------------------------------------------------------ temel yöntem
  yontem: {
    board: 'psu',
    init: { F1: 'blown', Q1: 'short' },
    steps: [
      { t: 'Şikâyeti dinle, cihazı tanı', d: 'Adaptör “hiç ışık yok” diye geldi. Ne zaman bozuldu, düştü mü, ıslandı mı, koku var mıydı? Kartı açınca önce bütün olarak bak: birincil (230 V) ve ikincil (12 V) tarafları ayır.', cam: 'all', mark: [] },
      { t: 'Gözle inceleme', d: 'Büyüteçle kartı tara: kararmış sigorta camı, şişmiş kondansatör, yanık direnç, çatlak lehim, is izi. F1’in camı içten kararmış: bu “sert kısa devre” işaretidir; sigorta kendi başına bozulmaz.', cam: 'F1', mark: ['F1'], tool: { kind: 'magnifier', at: 'F1' } },
      { t: 'Enerjisiz ölçüm: girişin direnci', d: 'Fiş çekili, C1 boşaltılmış. Multimetre Ω kipinde, AC giriş klemensinin iki ucu arası: sigorta kopuk olduğundan OL beklenir. Sigortanın arkasından ölçmek gerekiyor.', cam: 'J1', mark: ['J1'], meter: { mode: 'Ω', a: 'J1.1', b: 'J1.2', read: 'OL' } },
      { t: 'Sigortanın arkasındaki kısa devreyi ara', d: 'Köprü çıkışı + ile − arası (C1 uçları) diyot kipinde: 0,00 V ve bip. Bir şey kısa devre. Şüpheliler: C1, Q1 (MOSFET), köprü diyot.', cam: 'C1', mark: ['C1', 'BR1', 'Q1'], meter: { mode: '→|', a: 'C1.+', b: 'C1.−', read: '0.00' } },
      { t: 'Yarıya bölme: zinciri ayır', d: 'Q1’in savak (D) – kaynak (S) arası da 0,00. Q1’i kartan söküp tek başına ölçmeden kesin karar verme; ama en güçlü şüpheli o. Sorunu yarıya bölerek ilerle: önce güç katı, sonra kontrol.', cam: 'Q1', mark: ['Q1'], meter: { mode: '→|', a: 'Q1.S', b: 'Q1.D', read: '0.00' } },
      { t: 'Kök nedeni de bul', d: 'MOSFET kısa devre olduysa kapı direnci (R3), akım algılama direnci (R2) ve kontrol entegresi (U1) de zarar görmüş olabilir. Hepsini tek tek ölç, değiştireceklerin listesini yaz.', cam: { at: 'R2', dist: 9 }, mark: ['R2', 'R3', 'U1'], meter: { mode: 'Ω', a: 'R2.1', b: 'R2.2', read: '0.33' } },
      { t: 'Onar ve kaydet', d: 'Q1 ve F1 değiştirildi. Yaptığın her ölçümü ve değiştirdiğin parçaları not et: aynı model tekrar gelirse işin yarısı hazırdır.', cam: 'all', set: { Q1: 'new', F1: 'new' }, mark: ['Q1', 'F1'] },
      { t: 'İlk enerji: seri lamba ile', d: 'İlk kez enerji verirken girişe seri 60 W akkor lamba bağla: kısa devre kalmışsa lamba tam parlar ve kartı korur. Lamba bir an parlayıp sönüyorsa sorun yok.', cam: 'all', power: true, run: true, warn: true },
      { t: 'Çıkışı ölç', d: 'Çıkış klemensinde 12,0 V. Yük altında (ör. 1 A) gerilim düşmemeli; 15 dakika çalıştırıp ısınmayı kontrol et.', cam: 'J2', mark: ['J2'], meter: { mode: 'V⎓', a: 'J2.1', b: 'J2.2', read: '12.02' } },
    ],
  },

  guvenlik: {
    board: 'psu',
    init: {},
    steps: [
      { t: 'Tehlikeli bölgeyi tanı', d: 'Kırmızı taranmış bölge birincil taraf: burada 230 V AC ve doğrultulmuş ≈ 325 V DC var. Fiş takılıyken bu bölgeye dokunma; ölçümü tek elle yap.', cam: 'all', warn: true },
      { t: 'Fişi çek, beklemek yetmez', d: 'Fiş çekildikten sonra bile C1 (100 µF 400 V) dakikalarca, bazen saatlerce yüklü kalabilir. Önce ölç: C1 uçlarında 318 V!', cam: 'C1', mark: ['C1'], meter: { mode: 'V⎓', a: 'C1.+', b: 'C1.−', read: '318' }, warn: true },
      { t: 'Kondansatörü direnç ile boşalt', d: 'Tornavida ile kısa devre yapma (kıvılcım, ped kopması, göz yaralanması). Yalıtımlı uçlu 2,2 kΩ / 5 W direnci birkaç saniye uçlara tut: τ = R·C = 0,22 s, 5τ ≈ 1,1 s.', cam: 'C1', mark: ['C1'], tool: { kind: 'discharge', at: 'C1' }, meter: null, warn: true },
      { t: 'Boşaldığını doğrula', d: 'Boşalttıktan sonra tekrar ölç: 50 V’un altı, tercihen birkaç volt. Ölçmeden “boşalmıştır” deme.', cam: 'C1', mark: ['C1'], meter: { mode: 'V⎓', a: 'C1.+', b: 'C1.−', read: '0.4' } },
      { t: 'ESD: bileğini topraklı tut', d: 'İkincil taraftaki entegreler statik elektrikten zarar görür. Antistatik bileklik ve mat kullan; parçaları pinlerinden tutma.', cam: { at: 'U2', dist: 7 }, mark: ['U2', 'U3'] },
      { t: 'Canlı ölçüm: ayırma trafosu + seri lamba', d: 'Enerjili ölçüm gerekiyorsa cihazı ayırma (izolasyon) trafosu üzerinden ve seri lamba ile besle. Osiloskop şasesini asla birincil tarafa bağlama.', cam: 'all', power: true, run: true, warn: true },
      { t: 'Havya ve duman', d: 'Havya ucu 330–380 °C: sehpasına koy, duman emici kullan. Flux dumanını soluma; lehimden sonra ellerini yıka.', cam: { at: 'Q1', dist: 8 }, tool: { kind: 'iron', at: 'Q1.D' }, power: false, run: false },
    ],
  },

  aletler: {
    board: 'ctrl',
    init: {},
    steps: [
      { t: 'Gerilim (V⎓): paralel ölçülür', d: 'Kart USB’den besleniyor. Siyah prob şaseye (GND), kırmızı ölçülecek noktaya. Regülatör çıkışı: 3,30 V.', cam: 'U1', mark: ['U1'], power: true, run: true, meter: { mode: 'V⎓', a: 'U1.OUT', b: 'U1.GND', read: '3.30' } },
      { t: 'Direnç (Ω): enerjisiz ve paralel yol hesaba katılarak', d: 'Enerjiyi kes. R5’i kart üstünde ölçünce 328 Ω: paralel yol yoksa değer doğru çıkar. Şüphede bir bacağını kaldırıp tek başına ölç.', cam: 'R5', mark: ['R5'], power: false, run: false, meter: { mode: 'Ω', a: 'R5.1', b: 'R5.2', read: '328' } },
      { t: 'Diyot kipi (→|): eklemleri test et', d: 'D1’in anodu kırmızıda: 0,62 V (silisyum). Ters çevirince OL. İki yönde 0,00 → kısa; iki yönde OL → açık.', cam: 'D1', mark: ['D1'], meter: { mode: '→|', a: 'D1.1', b: 'D1.2', read: '0.62' } },
      { t: 'Süreklilik (•)))', d: 'Programlama soketi pin 1 ile MCU’nun GND pini arası: bip, 0,3 Ω. Kopuk yol, kablo, sigorta arama işinin en hızlı yolu.', cam: { at: 'J3', dist: 7 }, mark: ['J3'], meter: { mode: '•))', a: 'J3.1', b: 'U2.GND', read: '0.3' } },
      { t: 'Akım (A): seri bağlanır', d: 'Akım ölçerken prob soketini A/mA girişine taşı ve devreyi açıp araya gir. Gerilim ölçmeye geri dönerken soketi geri almayı unutursan sigortayı (ya da aleti) yakarsın.', cam: 'J1', mark: ['J1'], warn: true },
      { t: 'Kapasite ve ESR', d: 'C2 sökülüp ölçüldü: 21,6 µF (etiket 22 µF). Sağlamlık için asıl ölçüt ESR: bu boyda 0,5 Ω altı iyi.', cam: 'C2', mark: ['C2'], meter: { mode: 'ESR', a: 'C2.+', b: 'C2.−', read: '0.21' } },
      { t: 'Havya, flux, pompa, fitil', d: 'İyi bir lehim: temiz uç, doğru sıcaklık (kurşunlu 320–350 °C), flux, 2–3 saniye. Pompa ve fitil sökmede eski lehimi almak için.', cam: { at: 'J2', dist: 7 }, mark: ['J2'], tool: { kind: 'iron', at: 'J2.2' }, meter: null },
      { t: 'Sıcak hava ve termal arama', d: 'SMD parçaları sıcak hava ile sök (≈ 350 °C, orta hava). Kısa devre arıyorsan termal kamera ya da izopropil alkol buharlaşması en sıcak parçayı gösterir.', cam: 'U2', mark: ['U2'], tool: { kind: 'hotair', at: 'U2' } },
    ],
  },

  // ------------------------------------------------------------ güç kartı
  sigorta: {
    board: 'psu',
    init: { F1: 'blown', BR1: 'short' },
    steps: [
      { t: 'Belirti: hiç tepki yok', d: 'Cihaz fişe takılınca LED yanmıyor, ses yok. Kart açıldı; önce güvenlik: fiş çekili, C1 boşaltılıp ölçüldü.', cam: 'all', warn: true },
      { t: 'Sigortaya bak', d: 'F1’in camı içten kararmış, gümüş buğu var: telini buhar yapan büyük bir akım geçmiş. Bu bir “sert kısa devre” belirtisi. Yalnızca teli incelip kopmuşsa aşırı yük ya da yaşlanmadır.', cam: 'F1', mark: ['F1'], tool: { kind: 'magnifier', at: 'F1' } },
      { t: 'Sigortayı ölç', d: 'Ω kipinde F1 uçları: OL (açık devre). Sağlam bir 2 A sigorta 0,05–0,2 Ω gösterir.', cam: 'F1', mark: ['F1'], meter: { mode: 'Ω', a: 'F1.1', b: 'F1.2', read: 'OL' } },
      { t: 'Yeni sigortayı takmadan önce: neden attı?', d: 'Köprü diyodu diyot kipinde ölç: ~ uçlarından + ya: 0,00 V ve bip. Köprünün bir diyodu kısa devre. Sigortayı takıp enerji verseydin yine atacaktı.', cam: 'BR1', mark: ['BR1'], meter: { mode: '→|', a: 'BR1.~1', b: 'BR1.+', read: '0.00' } },
      { t: 'Zincirin devamını kontrol et', d: 'Q1 (MOSFET) D–S: 0,48 V (gövde diyodu, sağlam), C1: kısa değil, NTC1: 5,2 Ω. Sadece köprü bozuk.', cam: 'Q1', mark: ['Q1', 'C1', 'NTC1'], meter: { mode: '→|', a: 'Q1.S', b: 'Q1.D', read: '0.48' } },
      { t: 'Köprüyü sök', d: 'Havya + pompa ile dört bacağın lehimini al, köprüyü çıkar. Bacaklar delikte serbest kalmalı; zorla çekersen pedler kalkar.', cam: 'BR1', mark: ['BR1'], tool: { kind: 'pump', at: 'BR1.+' }, meter: null, set: { BR1: 'removed' } },
      { t: 'Yeni köprü ve aynı değerde sigorta', d: 'Aynı akım/gerilim sınıfında köprü (4 A 600 V) takıldı. Sigorta: aynı değer ve tip (T2A 250 V, gecikmeli). Daha büyük sigorta takmak yangın riskidir.', cam: { at: 'BR1', dist: 9 }, mark: ['BR1', 'F1'], set: { BR1: 'new', F1: 'new' }, tool: { kind: 'iron', at: 'BR1.−' } },
      { t: 'Seri lamba ile ilk enerji', d: 'Girişe seri 60 W lamba. Lamba kısa parlayıp sönüyor ve LED yanıyor: kısa devre yok.', cam: 'all', power: true, run: true, tool: null, warn: true },
      { t: 'Çıkış ve yük testi', d: 'Çıkış 12,0 V. Yük altında 30 dakika çalıştır, köprü ve sigorta ılık olmalı, sıcak değil.', cam: 'J2', mark: ['J2'], meter: { mode: 'V⎓', a: 'J2.1', b: 'J2.2', read: '12.01' } },
    ],
  },

  kondansator: {
    board: 'psu',
    init: { C5: 'bulged', C6: 'leak' },
    steps: [
      { t: 'Belirti: açılıp kapanıyor, vızıldıyor', d: 'Adaptör yük binince kesiliyor, LED titreyerek yanıyor. Çıkış kondansatörleri yaşlanınca bu klasik tablodur.', cam: 'all', power: true, run: false },
      { t: 'Gözle: şişmiş kapak', d: 'C5’in üst kapağındaki çentik (havalandırma) kubbeleşmiş; C6’nın altından kahverengi elektrolit sızmış. İkisi de bitmiş.', cam: 'C5', mark: ['C5', 'C6'], power: false, tool: { kind: 'magnifier', at: 'C5' } },
      { t: 'Çıkışta dalgalanma', d: 'Enerji verildi: çıkış ortalamada 11,2 V ama osiloskopta 1,8 V tepe-tepe dalgalanma var (sağlamı < 0,1 V). Kondansatör artık filtre etmiyor.', cam: 'J2', mark: ['J2'], power: true, meter: { mode: 'V~', a: 'J2.1', b: 'J2.2', read: '0.62' } },
      { t: 'ESR ölç', d: 'Enerjiyi kes, kondansatörü boşalt. ESR ölçerde C5: 2,4 Ω (1000 µF 25 V için sağlam değer ≈ 0,03–0,1 Ω). Kapasitesi okunsa bile ESR yüksekse çöptür.', cam: 'C5', mark: ['C5'], power: false, meter: { mode: 'ESR', a: 'C5.+', b: 'C5.−', read: '2.40' } },
      { t: 'Kutbu not et, sök', d: 'Kart üzerindeki yarım dolu daire ve kondansatördeki şerit eksi (−) ucu gösterir. Fotoğrafını çek, sonra iki bacağın lehimini alıp çıkar.', cam: 'C5', mark: ['C5', 'C6'], tool: { kind: 'pump', at: 'C5.−' }, meter: null, set: { C5: 'removed', C6: 'removed' } },
      { t: 'Pedleri temizle', d: 'Sızan elektrolit iletken ve aşındırıcıdır: izopropil alkol ve fırça ile pedleri ve çevresini temizle.', cam: 'C5', tool: { kind: 'brush', at: 'C5' } },
      { t: 'Doğru yedeği seç ve tak', d: 'Aynı kapasite (1000 µF), aynı ya da daha yüksek gerilim (25 V), 105 °C ve “düşük ESR” sınıfı. Çap ve boy yere sığmalı. Kutba dikkat: ters takılan elektrolitik patlar.', cam: { at: 'C5', dist: 7 }, mark: ['C5', 'C6'], set: { C5: 'new', C6: 'new' }, tool: { kind: 'iron', at: 'C6.+' } },
      { t: 'Test: dalgalanma kayboldu', d: 'Enerji verildi: çıkış 12,0 V, dalgalanma 0,03 V. Yük altında kesilme yok.', cam: 'J2', mark: ['J2'], power: true, run: true, tool: null, meter: { mode: 'V⎓', a: 'J2.1', b: 'J2.2', read: '12.00' } },
    ],
  },

  mosfet: {
    board: 'psu',
    init: { F1: 'blown', Q1: 'short', R2: 'burnt' },
    steps: [
      { t: 'Belirti: patlama sesi, sigorta kararmış', d: 'Cihaz “pat” sesiyle kapandı. Sigorta kararmış; sırada güç yarı iletkenleri var.', cam: 'all', mark: ['F1'] },
      { t: 'Gözle: MOSFET ve çevresi', d: 'Q1’in gövdesinde çatlak ve is izi; altındaki akım algılama direnci R2 kararmış. Zincirleme arıza.', cam: 'Q1', mark: ['Q1', 'R2'], tool: { kind: 'magnifier', at: 'Q1' } },
      { t: 'MOSFET’i diyot kipinde ölç', d: 'Sağlam N-MOSFET: kırmızı S’de, siyah D’de → 0,4–0,6 V (gövde diyodu); ters yönde OL. Burada her yönde 0,00 ve bip: D–S kısa devre.', cam: 'Q1', mark: ['Q1'], meter: { mode: '→|', a: 'Q1.S', b: 'Q1.D', read: '0.00' } },
      { t: 'Kapı direncini ve sürücüyü kontrol et', d: 'Kapı direnci R3 (22 Ω) sağlam: 22,3 Ω. MOSFET kısa olunca U1’in çıkış pini de zarar görebilir: değiştirmek ucuz, şüpheliyse değiştir.', cam: 'R3', mark: ['R3', 'U1'], meter: { mode: 'Ω', a: 'R3.1', b: 'R3.2', read: '22.3' } },
      { t: 'Akım algılama direnci', d: 'R2 (0,33 Ω) açık: OL. Değiştirilmezse yeni MOSFET korunmaz ve ilk açılışta yine yanar.', cam: 'R2', mark: ['R2'], meter: { mode: 'Ω', a: 'R2.1', b: 'R2.2', read: 'OL' } },
      { t: 'Sök: vida, yalıtkan, bacaklar', d: 'Soğutucu vidasını sök, bacakların lehimini pompa ile al. Altındaki yalıtkan pad ve burç (rondela) yeniden kullanılmaz.', cam: 'Q1', mark: ['Q1'], tool: { kind: 'screwdriver', at: 'Q1' }, meter: null, set: { Q1: 'removed', R2: 'removed' } },
      { t: 'Doğru yedek ve montaj', d: 'Aynı ya da üstü: V_DS ≥ 600 V, I_D ≥ 10 A, R_DS(on) ≤ eski, aynı paket (TO-220) ve pin sırası (G-D-S). Yeni termal pad + yalıtkan burç; vidayı sıkınca gövde–soğutucu arası Ω kipinde OL olmalı.', cam: 'Q1', mark: ['Q1', 'R2', 'F1'], set: { Q1: 'new', R2: 'new', F1: 'new' }, tool: { kind: 'iron', at: 'Q1.G' } },
      { t: 'Seri lamba ile dene', d: 'Seri lamba ile ilk enerji: lamba sönük, LED yanıyor. Q1 ılık: tamam.', cam: 'all', power: true, run: true, tool: null, warn: true },
      { t: 'Isınma kontrolü', d: '10 dakika tam yükte: Q1 kasası 58 °C. 90 °C üstü olsaydı soğutma ya da montajı tekrar gözden geçirirdik.', cam: 'Q1', mark: ['Q1'], thermal: { at: 'Q1', temp: '58 °C' } },
    ],
  },

  direnc: {
    board: 'psu',
    init: { R1: 'burnt' },
    steps: [
      { t: 'Belirti: tık sesi var, başlamıyor', d: 'Fişe takınca hiçbir şey olmuyor ama sigorta sağlam. Kontrol entegresi U1’in besleme (VCC) ayağında gerilim yok.', cam: 'all', power: true, run: false },
      { t: 'Başlatma direncine bak', d: 'U1’i ilk anda besleyen 330 kΩ başlatma direnci R1 sürekli yüksek gerilim altında ısınır: gövdesi kararmış, renk halkaları okunmuyor.', cam: 'R1', mark: ['R1'], power: false, tool: { kind: 'magnifier', at: 'R1' } },
      { t: 'Ölç: devre içinde', d: 'Enerjisiz, C1 boşaltılmış. R1 uçları arası: OL. Başlatma dirençleri genelde “değeri kaçarak” (330 kΩ → 2 MΩ) ya da tamamen açılarak bozulur.', cam: 'R1', mark: ['R1'], meter: { mode: 'Ω', a: 'R1.1', b: 'R1.2', read: 'OL' } },
      { t: 'Değeri bul', d: 'Renk halkası okunmuyorsa: şema, kart üzerindeki baskı, aynı kartın eşi ya da benzer devrelerde tipik değer (100–470 kΩ). Gücü ve gerilim dayanımı da önemli.', cam: { at: 'R1', dist: 6 }, mark: ['R1', 'U1'] },
      { t: 'Neden yandı?', d: 'U1’in VCC ayağı ile şase arasında kısa devre var mı? Diyot kipinde 0,5 V üstü: kısa yok. Direnç yaşlanmadan bozulmuş. Kısa olsaydı U1’i de değiştirmek gerekirdi.', cam: 'U1', mark: ['U1'], meter: { mode: '→|', a: 'U1.7', b: 'U1.5', read: '0.71' } },
      { t: 'Sök ve değiştir', d: 'Aynı değer (330 kΩ), en az aynı güç (0,5 W) ve gerilim dayanımı. Mümkünse iki seri 150 kΩ + 180 kΩ kullanarak gerilimi böl. Kart yüzeyinden 2–3 mm yukarıda tak: soğusun.', cam: 'R1', mark: ['R1'], set: { R1: 'new' }, tool: { kind: 'iron', at: 'R1.2' }, meter: null },
      { t: 'Test', d: 'Enerji: U1 VCC’de 14,5 V oluştu, kart çalıştı, çıkış 12 V.', cam: 'J2', mark: ['J2'], power: true, run: true, tool: null, meter: { mode: 'V⎓', a: 'J2.1', b: 'J2.2', read: '12.00' } },
    ],
  },

  trafo: {
    board: 'psu',
    init: { T1: 'burnt' },
    steps: [
      { t: 'Belirti: çıkış yok, MOSFET sağlam', d: 'Sigorta ve MOSFET sağlam, kontrol entegresi çalışıyor ama çıkış 0 V. Sıra güç trafosunda.', cam: 'all' },
      { t: 'Gözle: sargı bandı', d: 'T1’in sarı yalıtım bandı bir köşede kararmış; ısınma ve kısa devre spir belirtisi olabilir.', cam: 'T1', mark: ['T1'], tool: { kind: 'magnifier', at: 'T1' } },
      { t: 'Birincil sargı sürekliliği', d: 'P1–P2 arası Ω: sağlam birincil 0,5–2 Ω gösterir. Burada OL: sargı kopuk.', cam: 'T1', mark: ['T1'], meter: { mode: 'Ω', a: 'T1.P1', b: 'T1.P2', read: 'OL' } },
      { t: 'İkincil sargı', d: 'S1–S2 arası 0,1 Ω: sağlam. Sargılar arası (P1–S1): OL olmalı, aksi hâlde yalıtım delinmiş demektir — bu çok tehlikelidir.', cam: 'T1', mark: ['T1'], meter: { mode: 'Ω', a: 'T1.P1', b: 'T1.S1', read: 'OL' } },
      { t: 'Sök: büyük bacaklar, çok lehim', d: 'Trafonun bacakları kalın ve çok lehim tutar: önce taze lehim ekle, sonra pompa ve fitil. Isıyı uzun tutma, pedler kalkabilir.', cam: 'T1', mark: ['T1'], tool: { kind: 'wick', at: 'T1.P1' }, meter: null, set: { T1: 'removed' } },
      { t: 'Aynı trafo ile değiştir', d: 'Anahtarlamalı trafo özel sarılır: çekirdek tipi, sarım oranı, endüktans ve yalıtım aynı olmalı. Aynı kodlu yedek bulunamıyorsa genelde kartın tamamı değiştirilir.', cam: 'T1', mark: ['T1'], set: { T1: 'new' }, tool: { kind: 'iron', at: 'T1.S2' } },
      { t: 'Test', d: 'Çıkış 12,0 V, trafo yük altında 55 °C civarında.', cam: 'J2', mark: ['J2'], power: true, run: true, tool: null, meter: { mode: 'V⎓', a: 'J2.1', b: 'J2.2', read: '12.00' } },
    ],
  },

  // ------------------------------------------------------------ kontrol kartı
  regulator: {
    board: 'ctrl',
    init: { U1: 'burnt' },
    steps: [
      { t: 'Belirti: USB takılı, LED yanmıyor', d: 'Kart USB’den besleniyor ama hiçbir LED yanmıyor, MCU çalışmıyor.', cam: 'all', power: true, run: false },
      { t: 'Girişi ölç', d: 'Regülatör girişi (IN) – GND: 4,98 V. Besleme regülatöre kadar geliyor.', cam: 'U1', mark: ['U1'], meter: { mode: 'V⎓', a: 'U1.IN', b: 'U1.GND', read: '4.98' } },
      { t: 'Çıkışı ölç', d: 'Çıkış (OUT) – GND: 0,02 V. 3,30 V olmalıydı. Regülatör mü bozuk, yoksa çıkışı kısa devre eden bir yük mü var?', cam: 'U1', mark: ['U1'], meter: { mode: 'V⎓', a: 'U1.OUT', b: 'U1.GND', read: '0.02' } },
      { t: 'Yükü ayır: 3,3 V hattı kısa mı?', d: 'Enerjiyi kes. 3,3 V hattı ile GND arası Ω: 2,1 kΩ (normal). Hat kısa değil; regülatör kendisi bozuk.', cam: 'U2', mark: ['U2', 'C2'], power: false, run: false, meter: { mode: 'Ω', a: 'C2.+', b: 'C2.−', read: '2.1k' } },
      { t: 'Sök: büyük tablı SOT-223', d: 'Tab geniş bir bakır alana lehimli: önce flux, sonra sıcak hava (≈ 380 °C) ya da iki havya. Cımbızla kaldır.', cam: 'U1', mark: ['U1'], tool: { kind: 'hotair', at: 'U1' }, meter: null, set: { U1: 'removed' } },
      { t: 'Doğru yedek: pin sırası!', d: 'AMS1117-3.3: 1 = GND/ADJ, 2 = OUT (tab), 3 = IN. 7805’in sırası farklıdır (IN-GND-OUT): kodun ve paketin aynı olsa bile pin sırasını bilgi kartından doğrula.', cam: 'U1', mark: ['U1'], set: { U1: 'new' }, tool: { kind: 'iron', at: 'U1.OUT' } },
      { t: 'Test', d: 'Çıkış 3,30 V, LED’ler yandı. Regülatör ılık: 5 V → 3,3 V düşürürken 150 mA’de 0,25 W ısı verir.', cam: 'U1', mark: ['U1'], power: true, run: true, tool: null, meter: { mode: 'V⎓', a: 'U1.OUT', b: 'U1.GND', read: '3.30' } },
    ],
  },

  lehim: {
    board: 'ctrl',
    init: { J2: 'cracked' },
    steps: [
      { t: 'Belirti: dokununca çalışıyor', d: 'Röle çıkışı bazen çalışıyor, kartın kenarına dokununca ya da ısınınca kesiliyor. Bu, soğuk ya da çatlak lehimin klasik belirtisidir.', cam: 'all', power: true, run: false },
      { t: 'Büyüteçle bak: halka çatlak', d: 'Ağır ve kablo takılan parçaların (klemens, soket, trafo) bacak çevresinde ince, karanlık bir halka: lehim bacaktan ayrılmış. Isınıp soğuma ve kablo çekilmesi bunu yapar.', cam: { at: 'J2', dist: 5 }, mark: ['J2'], power: false, tool: { kind: 'magnifier', at: 'J2' } },
      { t: 'Kıpırdatarak ölç', d: 'Süreklilik kipinde klemens vidası ile kartın yolunu ölçerken klemense hafifçe bastır: bip kesilip geliyor. Arıza bulundu.', cam: 'J2', mark: ['J2'], meter: { mode: '•))', a: 'J2.2', b: 'K1.COM', read: 'OL' } },
      { t: 'Eski lehimi al', d: 'Oksitli ve çatlak lehimin üstüne yeni lehim ekleme. Önce flux, sonra pompa ya da fitille eski lehimi temizle.', cam: 'J2', mark: ['J2'], tool: { kind: 'wick', at: 'J2.1' }, meter: null },
      { t: 'Flux ve taze lehim', d: 'Ped ve bacağa flux sür, ucu ikisine birden değdir, 1–2 sn ısıt, teli eklemin karşı tarafından ver: lehim deliğe akıp parlak bir koni oluşturmalı.', cam: 'J2', mark: ['J2'], tool: { kind: 'iron', at: 'J2.2' }, set: { J2: 'ok' } },
      { t: 'Flux kalıntısını temizle', d: 'İzopropil alkol ve fırçayla flux artığını temizle; kalıntı zamanla nem çeker.', cam: 'J2', tool: { kind: 'brush', at: 'J2' } },
      { t: 'Test: zorla, ısıt, tekrar ölç', d: 'Klemense bastırırken süreklilik kesilmiyor: 0,2 Ω. Enerji verildi, röle çıkışı kararlı.', cam: 'J2', mark: ['J2'], power: true, run: true, tool: null, meter: { mode: '•))', a: 'J2.2', b: 'K1.COM', read: '0.2' } },
    ],
  },

  yol: {
    board: 'ctrl',
    init: { TR: 'broken' },
    steps: [
      { t: 'Belirti: regülatör çalışıyor, MCU beslenmiyor', d: 'U1 çıkışında 3,30 V var ama MCU’nun besleme pininde 0 V. Arada bir yerde kopukluk var.', cam: 'all', power: true, run: false },
      { t: 'Yolu takip et', d: 'Regülatör çıkışından MCU’ya giden yolu büyüteçle izle. Kartın düştüğü köşede lak (lehim maskesi) çatlamış, altındaki bakır kopmuş.', cam: { at: [-1.9, 0.2, 2.4], dist: 5 }, mark: ['TR'], power: false, tool: { kind: 'magnifier', at: 'TR' } },
      { t: 'Sürekliliği doğrula', d: 'Kopukluğun iki yanından ölç: OL. Aynı yolda iki ucu da ölç ki kopuk yerin tam burası olduğundan emin ol.', cam: { at: [-1.9, 0.2, 2.4], dist: 5 }, mark: ['TR'], meter: { mode: '•))', a: 'TR.a', b: 'TR.b', read: 'OL' } },
      { t: 'Laki kazı, bakırı kalayla', d: 'Kopuk yerin iki yanında 2–3 mm laki bistüri ya da cam elyaf kalemle kazı, flux sür ve parlak bakırı ince lehimle kalayla.', cam: { at: [-1.9, 0.2, 2.4], dist: 4 }, mark: ['TR'], tool: { kind: 'flux', at: 'TR' }, meter: null },
      { t: 'Köprü teli', d: 'İnce emaye bakır tel (0,2–0,3 mm) ya da bacak artığı ile kopuk yerin üstünden köprü kur ve iki ucu lehimle.', cam: { at: [-1.9, 0.2, 2.4], dist: 4 }, mark: ['TR'], tool: { kind: 'iron', at: 'TR.b' }, set: { TR: 'jumper' } },
      { t: 'Sabitle ve yalıt', d: 'Köprüyü UV lak ya da epoksi ile sabitle: titreşimde kopmasın, komşu yollara değmesin.', cam: { at: [-1.9, 0.2, 2.4], dist: 4 }, tool: { kind: 'syringe', at: 'TR' } },
      { t: 'Test', d: 'Süreklilik 0,1 Ω; enerji verince MCU 3,30 V aldı, LED’ler yandı.', cam: 'all', power: true, run: true, tool: null, meter: { mode: '•))', a: 'TR.a', b: 'TR.b', read: '0.1' } },
    ],
  },

  korozyon: {
    board: 'ctrl',
    init: { COR: 'dirty', SW1: 'worn' },
    steps: [
      { t: 'İlk müdahale: enerjiyi hemen kes', d: 'Cihaza sıvı döküldü. İlk iş fişi/USB’yi çek, bataryayı ayır. “Çalışıyor mu” diye açmak, ıslak kartta korozyonu hızlandırır ve kısa devre yaptırır.', cam: 'all', warn: true },
      { t: 'Hasarı gör', d: 'Butonların çevresinde yeşil-beyaz tuz birikintisi: sıvıdaki mineraller ve gerilim altında bakır aşınmış. Buton çevresi ve entegre ayakları en çok etkilenen yerler.', cam: 'COR', mark: ['COR', 'SW1'], tool: { kind: 'magnifier', at: 'COR' } },
      { t: 'İzopropil alkol ve fırça', d: '%99 izopropil alkol ile yumuşak fırçayla birikintileri çöz. Entegre altlarına alkolün girmesini sağla. Su bazlı temizleyici kullanma.', cam: 'COR', mark: ['COR'], tool: { kind: 'brush', at: 'COR' }, set: { COR: 'clean' } },
      { t: 'Yeniden bak: yenmiş yol var mı?', d: 'Temizlikten sonra bakırın inceldiği ya da koptuğu yer kaldı mı? Buton pinleri ile yol arasında süreklilik: 0,2 Ω, tamam.', cam: 'SW1', mark: ['SW1'], meter: { mode: '•))', a: 'SW1.1', b: 'SW1.3', read: '0.2' } },
      { t: 'Bozulan parçayı değiştir', d: 'SW1’in içine sıvı girip kontağı oksitlemiş: basınca 3 kΩ, bırakınca 40 kΩ. Değiştir.', cam: 'SW1', mark: ['SW1'], meter: { mode: 'Ω', a: 'SW1.1', b: 'SW1.2', read: '3.1k' } },
      { t: 'Yeni buton ve kurutma', d: 'Yeni buton lehimlendi. Kartı 40–50 °C’de birkaç saat kurut (pirinç içine gömme işe yaramaz).', cam: 'SW1', mark: ['SW1'], set: { SW1: 'new' }, tool: { kind: 'iron', at: 'SW1.2' }, meter: null },
      { t: 'Akım sınırlı ilk enerji', d: 'Ayarlı güç kaynağından 5 V, akım sınırı 150 mA. Akım 45 mA’da sabit: kısa devre yok, kart çalışıyor.', cam: 'all', power: true, run: true, tool: null },
    ],
  },

  port: {
    board: 'ctrl',
    init: { J1: 'loose' },
    steps: [
      { t: 'Belirti: kablo kıpırdayınca şarj kesiliyor', d: 'Telefon/cihaz ancak kablo belli açıda tutulunca şarj oluyor.', cam: 'all' },
      { t: 'Önce soketin içi', d: 'Işıkla soketin içine bak: tüy ve toz sıkışması çok sık neden. Plastik ya da tahta kürdanla temizle; metal kullanma.', cam: { at: 'J1', dist: 5 }, mark: ['J1'], tool: { kind: 'magnifier', at: 'J1' } },
      { t: 'Soket gövdesi oynuyor', d: 'Soket kartta oynuyor: gövdeyi tutan tırnak lehimleri çatlamış, kartta yamuk duruyor. Veri pinleri de zorlanmış.', cam: { at: 'J1', dist: 4 }, mark: ['J1'] },
      { t: 'Ölç: VBUS ulaşıyor mu?', d: 'Kablo takılı, USB metreden 5,05 V geliyor ama soketin VBUS pini ile kart arasında kopukluk: kıpırdatınca 0 V – 5 V arası oynuyor.', cam: { at: 'J1', dist: 5 }, mark: ['J1'], power: true, meter: { mode: 'V⎓', a: 'J1.VBUS', b: 'J1.GND', read: '1.70' } },
      { t: 'Sök: sıcak hava + düşük erime lehimi', d: 'Gövde tırnakları büyük bakıra lehimli. Düşük erime sıcaklıklı lehim ekle, flux sür, sıcak hava ile eşit ısıt ve cımbızla kaldır. Pedleri koparma.', cam: 'J1', mark: ['J1'], power: false, meter: null, tool: { kind: 'hotair', at: 'J1' }, set: { J1: 'removed' } },
      { t: 'Pedleri temizle ve kontrol et', d: 'Fitille pedleri düzle. Kalkmış ya da kopmuş ped varsa önce onu onar (bkz. Kopmuş yol ve kalkmış ped).', cam: 'J1', tool: { kind: 'wick', at: 'J1' } },
      { t: 'Yeni soket: önce tırnaklar', d: 'Soketi hizala, önce gövde tırnaklarını bol lehimle sabitle (mekanik dayanım), sonra ince uçla sinyal pinlerini lehimle. Köprü olmasın.', cam: { at: 'J1', dist: 4 }, mark: ['J1'], set: { J1: 'new' }, tool: { kind: 'iron', at: 'J1.SH' } },
      { t: 'Test', d: 'Kablo her açıda: 5,05 V, 1,1 A şarj akımı. Pinler arası kısa devre yok.', cam: 'J1', mark: ['J1'], power: true, run: true, tool: null, meter: { mode: 'V⎓', a: 'J1.VBUS', b: 'J1.GND', read: '5.05' } },
    ],
  },

  role: {
    board: 'ctrl',
    init: { K1: 'welded' },
    steps: [
      { t: 'Belirti: yük kapanmıyor', d: 'Kontrol kartı “kapat” dediği hâlde röle çıkışındaki yük çalışmaya devam ediyor. Röle tık sesi geliyor.', cam: 'all', power: true, run: true },
      { t: 'Bobini ölç', d: 'Enerjisiz: bobin A1–A2 arası 72 Ω (5 V röle için normal ≈ 70 Ω). Bobin sağlam.', cam: 'K1', mark: ['K1'], power: false, run: false, meter: { mode: 'Ω', a: 'K1.A1', b: 'K1.A2', read: '72' } },
      { t: 'Kontağı ölç: bırakılmışken', d: 'Röle bırakılmış konumda COM–NO arası 0,1 Ω olmamalıydı (OL beklenir). Kontaklar birbirine kaynamış.', cam: 'K1', mark: ['K1'], meter: { mode: 'Ω', a: 'K1.COM', b: 'K1.NO', read: '0.1' } },
      { t: 'Sürücüyü de kontrol et', d: 'Röle sürücü transistörü Q1 ve bobin uçlarındaki serbest geçiş diyodu D1: D1 diyot kipinde 0,58 V, sağlam. Diyot kopuk olsaydı bobinin geri tepmesi transistörü yakardı.', cam: 'D1', mark: ['D1', 'Q1'], meter: { mode: '→|', a: 'D1.1', b: 'D1.2', read: '0.58' } },
      { t: 'Neden kaynadı?', d: 'Röleye bağlanan yük (ör. LED sürücülü lamba ya da motor) açılışta çok yüksek ani akım çekiyor. Röle anma akımı yeterli olsa bile kontak kaynayabilir: daha yüksek akımlı ya da ani akıma dayanıklı röle seç.', cam: 'K1', mark: ['K1', 'J2'] },
      { t: 'Sök ve değiştir', d: 'Röle bacakları kalın: pompa ile tek tek temizle. Yedek: aynı bobin gerilimi (5 V), aynı pin düzeni, kontak akımı ve gerilimi en az eskisi kadar.', cam: 'K1', mark: ['K1'], tool: { kind: 'pump', at: 'K1.COM' }, set: { K1: 'new' } },
      { t: 'Test', d: 'Bırakılmışken COM–NO: OL; çekince 0,05 Ω. Yük açılıp kapanıyor.', cam: 'K1', mark: ['K1'], power: true, run: true, tool: null, meter: { mode: 'Ω', a: 'K1.COM', b: 'K1.NO', read: 'OL' } },
    ],
  },

  buton: {
    board: 'ctrl',
    init: { SW2: 'worn' },
    steps: [
      { t: 'Belirti: tuş bazen algılanmıyor', d: 'MODE tuşuna birkaç kez basmak gerekiyor ya da tek basışta iki kez algılıyor.', cam: 'all', power: true, run: true },
      { t: 'Kontak direncini ölç', d: 'Enerjisiz, Ω kipinde basılıyken 1–2 numaralı uçlar: 850 Ω ve oynuyor. Sağlam bir tuş basılıyken < 0,5 Ω gösterir.', cam: 'SW2', mark: ['SW2'], power: false, run: false, meter: { mode: 'Ω', a: 'SW2.1', b: 'SW2.2', read: '850' } },
      { t: 'Çekme (pull-up) direncini de kontrol et', d: 'Giriş pinindeki çekme direnci ya da MCU içi çekme açık değilse tuş da “bozuk” görünür. Bırakılmışken pin 3,3 V olmalı.', cam: 'U2', mark: ['U2', 'SW2'] },
      { t: 'Temizleme denemesi', d: 'Açılabilen tuşlarda kontak temizleyici sprey ve birkaç basış işe yarayabilir. Mikro dokunsal tuşlar (6×6 mm) kapalıdır; değiştirmek daha sağlam çözümdür.', cam: 'SW2', mark: ['SW2'], tool: { kind: 'spray', at: 'SW2' } },
      { t: 'Sök ve değiştir', d: 'Dört bacağın lehimini pompa ile al, tuşu çıkar. Aynı boy (6×6 mm), aynı yükseklik, aynı basma kuvveti.', cam: 'SW2', mark: ['SW2'], tool: { kind: 'iron', at: 'SW2.4' }, set: { SW2: 'new' } },
      { t: 'Test', d: 'Basılıyken 0,1 Ω, bırakınca OL. Yazılımda zıplama (debounce) süresi 20–50 ms yeterli.', cam: 'SW2', mark: ['SW2'], power: true, run: true, tool: null, meter: { mode: 'Ω', a: 'SW2.1', b: 'SW2.2', read: '0.1' } },
    ],
  },

  entegre: {
    board: 'ctrl',
    init: { U2: 'burnt' },
    steps: [
      { t: 'Belirti: güç kaynağı akım sınırında', d: 'Kart ayarlı güç kaynağından beslenince akım sınırına (500 mA) dayanıyor, gerilim 1,2 V’a çöküyor. 3,3 V hattında kısa devre var.', cam: 'all', power: true, run: false },
      { t: 'Hattın şaseye direnci', d: 'Enerjisiz: 3,3 V hattı (C2 +) ile GND arası 0,8 Ω. Normalde birkaç kΩ olmalıydı. Hatta bağlı onlarca parçadan biri kısa.', cam: 'C2', mark: ['C2'], power: false, run: false, meter: { mode: 'Ω', a: 'C2.+', b: 'C2.−', read: '0.8' } },
      { t: 'Gerilim enjeksiyonu', d: 'Kısa hatta, güç kaynağından düşük gerilim (1 V) ve yüksek akım sınırı (1–2 A) ver. Kısa devre olan parça ısınır, diğerleri soğuk kalır.', cam: 'U2', mark: ['U2'], power: true, warn: true },
      { t: 'Sıcak noktayı bul', d: 'Termal kamera: MCU (U2) 71 °C, çevresi oda sıcaklığında. Kamera yoksa izopropil alkol sür: ilk buharlaşan yer sıcaktır.', cam: 'U2', mark: ['U2'], thermal: { at: 'U2', temp: '71 °C' } },
      { t: 'Neden bozuldu?', d: 'Statik elektrik (ESD), girişe dışarıdan verilen 5 V ya da yanlış bağlantı. Dışa açılan pinlere koruma (seri direnç, TVS diyot) var mı, bak.', cam: 'U2', mark: ['U2', 'J3'], power: false, thermal: null },
      { t: 'Sıcak hava ile sök', d: 'Çevreyi Kapton bantla koru, flux sür. 350 °C, orta hava, düzgün daireler: lehim erince cımbızla kaldır. Kartı alttan ön ısıtmak işi kolaylaştırır.', cam: 'U2', mark: ['U2'], tool: { kind: 'hotair', at: 'U2' }, set: { U2: 'removed' } },
      { t: 'Pedleri hazırla ve yenisini tak', d: 'Fitille pedleri düzle. Yeni entegrenin 1 numaralı pin işaretini karttakiyle eşle, bir köşeyi sabitle, hizayı kontrol et, sonra flux ve sürükleme lehimi.', cam: 'U2', mark: ['U2'], set: { U2: 'new' }, tool: { kind: 'iron', at: 'U2.IO' } },
      { t: 'Yazılımı yükle ve test et', d: 'Yeni mikrodenetleyici boştur: programlama soketinden yazılımı yükle. 3,3 V hattı 3,30 V, akım 38 mA.', cam: 'J3', mark: ['J3'], power: true, run: true, tool: null, meter: { mode: 'V⎓', a: 'C2.+', b: 'C2.−', read: '3.30' } },
    ],
  },

  isinma: {
    board: 'cooler',
    init: { HS: 'dusty', CPU: 'dry', FAN: 'stuck' },
    steps: [
      { t: 'Belirti: yük altında kapanıyor', d: 'Cihaz bir süre çalışınca yavaşlıyor ve kendiliğinden kapanıyor. Fan sesi yok ya da çok yüksek.', cam: 'all', power: true, run: false, thermal: { at: 'CPU', temp: '96 °C' } },
      { t: 'Fanı kontrol et', d: 'Enerji varken fan dönmüyor. Fan soketinde 12 V var: sorun fanda. Elle çevirince sıkı dönüyor: yatak kurumuş.', cam: 'FAN', mark: ['FAN', 'J4'], thermal: null, meter: { mode: 'V⎓', a: 'J4.1', b: 'J4.2', read: '12.0' } },
      { t: 'Soğutucuyu sök', d: 'Enerjiyi kes. Fanı ve soğutucu vidalarını çapraz sırayla gevşet, soğutucuyu hafifçe çevirerek kaldır (kurumuş macun yapıştırır).', cam: 'HS', mark: ['HS'], power: false, meter: null, tool: { kind: 'screwdriver', at: 'HS' }, set: { FAN: 'removed', HS: 'removed' } },
      { t: 'Kurumuş macun', d: 'İşlemcinin üstündeki macun kurumuş, çatlamış: ısıyı iletmiyor, yalıtıyor. İzopropil alkol ve tüy bırakmayan bezle tamamen temizle.', cam: 'CPU', mark: ['CPU'], tool: { kind: 'brush', at: 'CPU' }, set: { CPU: 'clean' } },
      { t: 'Yeni termal macun', d: 'Bezelye tanesi kadar macun ortaya: soğutucu bastırınca yayılır. Çok macun da kötüdür; macun ince bir dolgu olmalı.', cam: 'CPU', mark: ['CPU'], tool: { kind: 'syringe', at: 'CPU' }, set: { CPU: 'paste' } },
      { t: 'Soğutucu ve fanı temizle', d: 'Kanatçıklar arasındaki toz keçesi hava akışını kesmiş. Fırça ve basınçlı hava ile temizle (fanı tutarak, döndürmeden). Fan yatağı kurumuşsa fanı değiştir.', cam: { at: 'HS', dist: 9 }, mark: ['HS', 'FAN'], tool: null, set: { HS: 'ok', FAN: 'new' } },
      { t: 'Test: yük altında sıcaklık', d: 'Aynı yükte 30 dakika: işlemci 64 °C, fan rahat dönüyor. Kapanma yok.', cam: 'all', power: true, run: true, thermal: { at: 'CPU', temp: '64 °C' } },
    ],
  },

  // ------------------------------------------------------------ kablo, batarya, motor, aydınlatma
  kablo: {
    board: 'cord',
    init: { W1: 'broken' },
    steps: [
      { t: 'Belirti: kablo kıpırdayınca kesiliyor', d: 'Cihaz ancak kablo belli bir açıdayken çalışıyor. Kopma çoğunlukla fişin hemen arkasında ya da cihaza girdiği yerdeki kıvrımda olur.', cam: 'all' },
      { t: 'Kabloyu incele', d: 'Gerilme önleyicinin çıkışında dış kılıf ezilmiş, damarlardan biri açığa çıkmış. Bu kablo onarılmaz; o bölüm kesilip atılacak.', cam: { at: 'SR1', dist: 7 }, mark: ['W1', 'SR1'], tool: { kind: 'magnifier', at: 'W1' } },
      { t: 'Süreklilik: kıvırarak ölç', d: 'Fişin faz pini ile klemens L ucu arası süreklilik: kabloyu kıvırınca bip kesiliyor. Nötr ve toprak damarlarını da ölç.', cam: 'all', mark: ['W1'], meter: { mode: '•))', a: 'P1', b: 'TB1.1', read: 'OL' } },
      { t: 'Hasarlı bölümü kes', d: 'Hasarın 5 cm ötesinden temiz kes. Kablo kısalır ama kopuk bölümü bantla “tamir” etmek yangın ve çarpılma riskidir.', cam: { at: 'SR1', dist: 8 }, mark: ['W1'], meter: null, tool: { kind: 'cutter', at: 'W1' }, set: { W1: 'cut' } },
      { t: 'Soy, yüksük tak, doğru klemense bağla', d: 'Dış kılıfı soy, damarları 8 mm aç, uçlara yüksük (pabuç) sık. Kahverengi → L, mavi → N, yeşil-sarı → PE. Toprak damarını diğerlerinden biraz uzun bırak: kablo çekilirse en son o kopsun.', cam: { at: 'TB1', dist: 10, dir: [0.15, 1.5, 0.5] }, mark: ['TB1'], tool: { kind: 'screwdriver', at: 'TB1.2' }, set: { W1: 'ok' } },
      { t: 'Gerilme önleyiciyi sık', d: 'Kablo kılıfı gerilme önleyicinin içinde sıkışmalı: kablo çekilince damarlar değil kılıf yük taşır.', cam: 'SR1', mark: ['SR1'], tool: null },
      { t: 'Test: süreklilik ve yalıtım', d: 'L, N ve PE süreklilik: 0,1 Ω. Damarlar arası ve gövdeye yalıtım (500 V yalıtım ölçerde): > 100 MΩ.', cam: 'all', mark: ['W1', 'P1'], meter: { mode: '•))', a: 'P1', b: 'TB1.1', read: '0.1' } },
    ],
  },

  batarya: {
    board: 'pack',
    init: { B2a: 'low', B2b: 'low' },
    steps: [
      { t: 'Belirti: çabuk bitiyor, hemen kesiliyor', d: 'Akülü cihaz şarj gösterdiği hâlde kısa sürede kapanıyor. 3S2P paket: üç seri grup, her grupta iki paralel hücre.', cam: 'all' },
      { t: 'Paket gerilimi', d: 'BMS çıkışında 0 V: koruma devreye girmiş. Toplam hücre gerilimi 9,1 V.', cam: 'BMS', mark: ['BMS'], meter: { mode: 'V⎓', a: 'B1a.−', b: 'B3a.+', read: '9.1' } },
      { t: 'Grup gerilimlerini tek tek ölç', d: 'Grup 1: 3,62 V, grup 3: 3,60 V, grup 2: 1,88 V. Grup 2 aşırı boşalmış: dengesizlik ve BMS kilidi buradan.', cam: 'B2a', mark: ['B2a', 'B2b'], meter: { mode: 'V⎓', a: 'B2a.+', b: 'B2a.−', read: '1.88' } },
      { t: '2,5 V altındaki hücreye güvenme', d: 'Uzun süre 2 V civarında kalmış Li-ion hücrede iç yapı bozulmuş olabilir; şarj edilirse ısınma ve yangın riski var. Bu hücreler değiştirilir.', cam: 'B2a', mark: ['B2a', 'B2b'], warn: true },
      { t: 'Hücreleri çıkar: hücreye havya değmez', d: 'Nikel şeridi kesip grup 2’yi çıkar. Hücreye doğrudan lehim yapılmaz (iç ısı hasarı); punta kaynağı kullanılır.', cam: 'B2a', mark: ['B2a', 'B2b'], meter: null, tool: { kind: 'cutter', at: 'B2a.+' }, set: { B2a: 'removed', B2b: 'removed' } },
      { t: 'Eşleşen hücre tak', d: 'Aynı tip, aynı kapasite, mümkünse aynı yaşta ve iç direnci yakın hücreler. Takmadan önce gerilimleri diğer gruplarla ±0,05 V içinde olsun.', cam: 'B2a', mark: ['B2a', 'B2b'], tool: { kind: 'tweezers', at: 'B2a' }, set: { B2a: 'new', B2b: 'new' } },
      { t: 'Dengeli şarj ve test', d: 'Paket dengeleyici şarj cihazında doldurulur: her grup 4,20 V. BMS kilidi kalktı, çıkışta 12,6 V.', cam: 'all', mark: ['BMS'], tool: { kind: 'charger', at: 'BMS' }, power: true, run: true, meter: { mode: 'V⎓', a: 'B1a.−', b: 'B3a.+', read: '12.6' } },
    ],
  },

  motor: {
    board: 'fan',
    init: { BR: 'worn' },
    steps: [
      { t: 'Belirti: motor dönmüyor ya da takılarak dönüyor', d: 'Fan bazen dönüyor, bazen elle itince kalkıyor. Fırçalı motorlarda ilk şüpheli fırçalar ve kolektördür.', cam: 'all', power: true, run: false },
      { t: 'Uçlarda gerilim var mı?', d: 'Motor uçlarında 12,0 V var: sürücü çalışıyor, sorun motorda.', cam: 'M1', mark: ['M1'], meter: { mode: 'V⎓', a: 'M1.+', b: 'M1.−', read: '12.0' } },
      { t: 'Sargı direnci', d: 'Enerjisiz: motor uçları arası mili yavaşça çevirerek ölç. Değer 3–4 Ω arasında kalmalı; birden OL’ye çıkıyorsa fırça temas etmiyor ya da kolektör dilimi kopuk.', cam: 'M1', mark: ['M1'], power: false, run: false, meter: { mode: 'Ω', a: 'M1.+', b: 'M1.−', read: 'OL' } },
      { t: 'Arka kapağı aç: fırçalar', d: 'Karbon fırçalar aşınıp kısalmış; yayı artık kolektöre bastıramıyor. Kolektör karbon tozuyla kararmış.', cam: { at: 'BR', dist: 12, dir: [0.9, 0.9, 0.6] }, mark: ['BR'], meter: null, tool: { kind: 'magnifier', at: 'BR' } },
      { t: 'Kolektörü temizle', d: 'Kolektörü izopropil alkollü bezle ya da çok ince zımparayla parlat. Dilimler arasındaki karbon tozunu kürdanla temizle.', cam: { at: 'BR', dist: 12, dir: [0.9, 0.9, 0.6] }, mark: ['BR'], tool: { kind: 'brush', at: 'BR' } },
      { t: 'Yeni fırça', d: 'Aynı ölçü ve sertlikte fırça tak; kolektöre tam otursun. Rulman/yatak sesi varsa yağla ya da değiştir.', cam: { at: 'BR', dist: 12, dir: [0.9, 0.9, 0.6] }, mark: ['BR'], tool: { kind: 'tweezers', at: 'BR' }, set: { BR: 'new' } },
      { t: 'Test', d: 'Motor uçları arası 3,4 Ω kararlı. Enerji: fan düzgün dönüyor, akım 0,35 A.', cam: 'all', power: true, run: true, tool: null, meter: { mode: 'Ω', a: 'M1.+', b: 'M1.−', read: '3.4' } },
    ],
  },

  led: {
    board: 'led',
    init: { D7: 'dark' },
    steps: [
      { t: 'Belirti: LED ampul hiç yanmıyor', d: 'Ampul açıldı: 12 LED seri bağlı. Seri dizide bir LED açık devre olunca hiçbiri yanmaz.', cam: 'all', power: true, run: false },
      { t: 'Gözle ara: siyah nokta', d: 'Büyüteçle LED’lerin sarı fosfor yüzeyine bak: D7’nin ortasında yanık siyah nokta var.', cam: 'D7', mark: ['D7'], power: false, tool: { kind: 'magnifier', at: 'D7' } },
      { t: 'Diyot kipinde test', d: 'Beyaz LED’in iletim gerilimi ≈ 2,8–3,2 V; çoğu multimetre bu kipte zor yakar ama sağlam LED hafifçe ışır. D7: OL, ışık yok.', cam: 'D7', mark: ['D7'], meter: { mode: '→|', a: 'D7.A', b: 'D7.K', read: 'OL' } },
      { t: 'Neden yandı? Sürücüye bak', d: 'Sürücü çıkış kondansatörü kurumuşsa ya da sürücü akımı yüksekse LED’ler aşırı ısınır. Sürücünün sabit akım değerini ve kondansatörünü kontrol et.', cam: 'DRV', mark: ['DRV', 'CD'], meter: { mode: 'ESR', a: 'CD.+', b: 'CD.−', read: '1.9' } },
      { t: 'LED’i değiştir', d: 'Alüminyum kart ısıyı çok iyi dağıtır: alttan ısıtıcı plaka ya da sıcak hava ile ısıt, eski LED’i kaldır, aynı boy ve renk sıcaklığında yenisini kutbuna dikkat ederek oturt.', cam: 'D7', mark: ['D7'], tool: { kind: 'hotair', at: 'D7' }, meter: null, set: { D7: 'new', CD: 'new' } },
      { t: 'Köprülemek neden kötü fikir', d: 'Bozuk LED’i telle köprülersen dizi gerilimi düşer; sabit gerilimli basit sürücülerde akım artar ve diğer LED’ler daha hızlı yanar. Değiştir, köprüleme.', cam: 'D7', mark: ['D7'] },
      { t: 'Test', d: 'Enerji: 12 LED de eşit parlaklıkta yanıyor. 15 dakika sonra kart sıcaklığı 70 °C altında.', cam: 'all', power: true, run: true, tool: null },
    ],
  },
};


/** Senaryonun her adımındaki birikmiş durum: { states, power, run } (testler ve sahne için) */
export function stateAt(scene, i) {
  const states = { ...scene.init };
  let power = false;
  let run = false;
  for (let k = 0; k <= i && k < scene.steps.length; k++) {
    const s = scene.steps[k];
    Object.assign(states, s.set || {});
    if ('power' in s) power = !!s.power;
    if ('run' in s) run = !!s.run;
    if (!power) run = false;
  }
  return { states, power, run };
}
