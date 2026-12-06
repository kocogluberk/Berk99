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
};
