// Robot ve drone parçalarının teknik bilgi kartları (üretici datasheet'lerinden özet değerler).

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });

export const ROBOT_SHEETS = {
  wheelenc: S(
    [['Sensör', 'Optik çatal (ITR9608 / H206) + LM393'], ['Disk', '20 delik → 20 darbe/tur'], ['Çözünürlük (Ø66 mm teker)', '≈ 1,04 cm/darbe'], ['Besleme', '3,3 – 5 V'], ['Çıkış', 'D0 dijital (delik: HIGH), A0 analog']],
    { VCC: 'Besleme', GND: 'Toprak', D0: 'Dijital darbe çıkışı (kesme pinine: Uno 2/3)', A0: 'Analog çıkış (fototransistör)' },
    'IR LED’in ışığı diskteki delikten geçince fototransistör iletime geçer; LM393 bunu kare dalgaya çevirir. Darbe sayısı / 20 = tur; tur × çevre = yol. İki tekerin farkı dönüş açısını verir (odometri).',
    ['Belirli mesafe gitme (ör. tam 1 m)', 'Tam 90° dönüş', 'Hız ölçümü ve hız PID’i', 'Odometri ile konum tahmini'],
    ['Sayacı volatile long yap; kesme fonksiyonu kısa olsun.', 'Tek kanallıdır, yönü bilmez.', 'Tekerlek kayarsa yol hatalı ölçülür.'],
  ),
  linearray5: S(
    [['Sensör', '5 × TCRT5000 (IR LED + fototransistör)'], ['Aralık', '16 mm'], ['Yükseklik', '5 – 15 mm zemine'], ['Çıkış', '5 analog (siyah: yüksek, beyaz: düşük)'], ['Besleme', '5 V, ~100 mA']],
    { VCC: 'Besleme (5 V)', GND: 'Toprak', S1: 'En sol sensör (analog)', S2: 'Sol', S3: 'Orta', S4: 'Sağ', S5: 'En sağ sensör (analog)' },
    'Her sensör altındaki zeminin yansımasını ölçer; analog okuma çizginin sensöre ne kadar girdiğini söyler. Konum = Σ(değer × konum) / Σ(değer) ağırlıklı ortalaması çizginin robota göre yerini −2…+2 arasında verir; PID bu hatayı sıfırlamaya çalışır.',
    ['PID çizgi izleyen yarış robotu', 'Kavşak ve dönemeç algılama', 'Çizgi kaybolunca son yönü hatırlama'],
    ['Açılışta beyaz/siyah kalibrasyonu yap (en küçük/en büyük değer).', 'Güneş ışığı ve parlak zemin yanıltabilir.', 'Zemin yüksekliği değişirse okumalar da değişir.'],
  ),
  sharpir: S(
    [['Aralık', '10 – 80 cm'], ['Çıkış', 'Analog: 10 cm ≈ 2,3 V, 80 cm ≈ 0,4 V'], ['Yenileme', '~38 ms'], ['Akım', '~30 mA'], ['Besleme', '4,5 – 5,5 V']],
    { VO: 'Analog mesafe çıkışı', GND: 'Toprak', VCC: 'Besleme (5 V)' },
    'IR LED ışık noktası gönderir; dönen ışığın konum algılayıcı (PSD) üzerindeki yeri cismin açısına, açı da mesafeye bağlıdır (üçgenleme). Bu yüzden renkten çok az etkilenir ve çıkış mesafeyle ters orantılıdır.',
    ['Sumo robotunda rakip algılama', 'Duvar takibi', 'Ultrasondan hızlı engel algılama'],
    ['10 cm altında okuma yeniden düşer: sensörü gövdenin 10 cm gerisine koy.', 'VCC–GND arasına 10 µF kondansatör (akım darbeleri).', 'mesafe ≈ 27,7 × V^−1,2 eğrisini kullan, doğrusal değil.'],
  ),
  tcs34725: S(
    [['Kanal', 'R, G, B, Clear (16 bit)'], ['Arayüz', 'I2C, adres 0x29'], ['IR süzgeci', 'Var'], ['Aydınlatma', 'Beyaz LED (LED pini ile kapatılır)'], ['Besleme', '3,3 – 5 V (VIN)']],
    { LED: 'Beyaz LED kontrolü (LOW: kapalı)', INT: 'Kesme çıkışı', SDA: 'I2C veri (Uno: A4)', SCL: 'I2C saat (Uno: A5)', '3V3': '3,3 V çıkış', GND: 'Toprak', VIN: 'Besleme (3,3–5 V)' },
    'Fotodiyot dizisinin üstünde kırmızı, yeşil, mavi ve süzgeçsiz kanallar vardır. Her kanalın biriktirdiği ışık 16 bitlik sayıya çevrilir. Oranlar rengi, açık kanal parlaklığı verir.',
    ['Renkli kavşakta karar veren robot', 'Renge göre nesne ayıklama', 'Renk sıcaklığı ve lux ölçümü'],
    ['Sensör zemine 3–10 mm yakın olmalı.', 'Ortam ışığı değişince oranlar kayar: LED’i açık tut.', 'Simülatörde readRed/readGreen/readBlue ve red8/green8/blue8 kullan.'],
  ),
  lipo4s: S(
    [['Hücre', '4S1P LiPo (4 × 3,7 V)'], ['Gerilim', '16,8 V dolu · 14,8 V nominal · 13,2 V boş'], ['Kapasite', '1300 mAh'], ['Boşalma', '100C sürekli (130 A)'], ['İç direnç', '~5,5 mΩ / hücre'], ['Ağırlık', '~168 g'], ['Konnektör', 'XT60 + JST-XH denge']],
    { '+': 'Artı (kırmızı, XT60)', '−': 'Eksi (siyah, XT60)' },
    'Lityum polimer hücreler seri bağlanarak gerilim toplanır. Yüksek C değeri iç direncin çok düşük olduğunu gösterir: 100 A çekilince bile gerilim yalnızca ~2,5 V düşer (sarkma). Gerilim yük altında ölçülürse hücre durumu yanlış okunur.',
    ['5" FPV drone', 'İtki test standı', 'Yüksek akımlı RC araçlar'],
    ['Hücre başına 3,3 V altına boşaltma: kalıcı hasar.', 'Şişmiş pili kullanma, ateşe dayanıklı torbada şarj et.', 'Depolarken hücre başına 3,8 V (depolama şarjı).', 'Kısa devre yüzlerce amper akıtır: XT60 kapağını tak.'],
  ),
  esc: S(
    [['Sürekli akım', '30 A (anlık 40 A, 10 s)'], ['Pil', '2–6S LiPo'], ['Giriş', 'PWM 1000–2000 µs (50–490 Hz), Oneshot, DShot'], ['Yazılım', 'BLHeli_S'], ['BEC', '5 V / 2 A doğrusal'], ['Ağırlık', '~25 g']],
    { 'B+': 'Pil artı (kırmızı kalın kablo)', 'B−': 'Pil eksi (siyah kalın kablo)', SİN: 'Gaz sinyali (beyaz/sarı servo kablosu)', '5V': 'BEC 5 V çıkışı (kırmızı ince)', GND: 'Sinyal toprağı (siyah/kahverengi ince)', A: 'Motor fazı A', B: 'Motor fazı B', C: 'Motor fazı C' },
    'Altı MOSFET’ten oluşan üç fazlı köprü motor sargılarını sırayla anahtarlar. Rotorun konumu, o an boşta kalan sargıdaki geri EMF’nin sıfırdan geçişinden bulunur (sensörsüz). Gaz sinyali MOSFET’lerin PWM doluluğunu belirler.',
    ['Drone motorlarını sürmek', 'RC uçak/araç motoru', 'İtki standında Arduino ile gaz kontrolü (Servo.writeMicroseconds)'],
    ['Açılışta gaz en düşükte olmalı; yoksa silahlanmaz (güvenlik).', 'Açılışta tam gaz → kalibrasyon kipi: sonra en düşüğe çek.', 'Pervaneyi ilk denemede takma!', 'Sinyal toprağını Arduino GND’ye bağla.'],
  ),
  bldc: S(
    [['Tip', 'Dış rotorlu fırçasız (outrunner), 12N14P'], ['KV', 'volt başına boşta dev/dk (ör. 2450)'], ['Faz direnci', '~50 mΩ (2207)'], ['En yüksek akım', '~48 A (2207, 10 s)'], ['Mil', 'M5 vidalı, 5 mm']],
    { A: 'Faz A (ESC çıkışı)', B: 'Faz B', C: 'Faz C' },
    'Sabit stator sargılarında dönen manyetik alan, mıknatıslı dış çanı (rotoru) peşinden sürükler. Hız ≈ KV × gerilim (boşta); pervane yükü altında daha düşük. Tork ∝ akım: I = (V − ω/KV)/R. Pervanenin itkisi devrin karesiyle, gücü küpüyle artar.',
    ['Drone ve RC uçak', 'İtki/verim ölçümü (g/W)', 'Gimbal (düşük KV)'],
    ['Pervane yönü ve vidanın yönü motor dönüşüyle uyumlu olmalı.', 'Büyük pervane + yüksek KV = aşırı akım, motor yanar.', 'Yön değiştirmek için herhangi iki fazı yer değiştir.'],
  ),
  hx711: S(
    [['ADC', '24 bit, 10 / 80 örnek/s'], ['Kazanç', '128 (A kanalı) / 64 / 32'], ['Yük hücresi', '5 kg, 1 mV/V, alüminyum çubuk'], ['Besleme', '2,6 – 5,5 V, ~1,5 mA'], ['Arayüz', 'DT (veri) + SCK (saat), seri']],
    { VCC: 'Besleme', GND: 'Toprak', DT: 'Veri çıkışı (dijital pine)', SCK: 'Saat girişi (dijital pine)' },
    'Yük hücresindeki dört gerinim ölçer bir Wheatstone köprüsü oluşturur; çubuk eğilince dirençler değişir ve köprüde birkaç mikrovoltluk gerilim oluşur. HX711 bunu 128 kat yükseltip 24 bitlik sayıya çevirir. gram = (ham − sıfır kayması) / katsayı.',
    ['Motor itki standı', 'Mutfak/kargo terazisi', 'Kuvvet ve tork ölçümü'],
    ['Önce tare() ile boşta sıfırla.', 'Katsayıyı bilinen bir ağırlıkla bul: katsayı = (ham − sıfır) / gram.', 'Titreşim okumayı oynatır: get_units(5) ile ortalama al.', 'Yük hücresinin ok işareti kuvvet yönünü gösterir.'],
  ),
};
