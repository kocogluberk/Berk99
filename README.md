# Devre 3B ⚡

Girdiğiniz bilgilere göre bir **elektrik devresi oluşturan** ve bu devre üzerinde **3B olarak oynamanızı** sağlayan Windows masaüstü programı.

## Özellikler

### Malzeme kütüphanesi (70+ parça)

| Kategori | Parçalar |
| --- | --- |
| Kaynaklar | Pil (AA, AAA, 9 V, CR2032, Li-ion 18650, 4×AA veya özel), ayarlı DC güç kaynağı, AC kaynak (6–230 V, 50/60 Hz), toprak (GND) |
| Pasif | Direnç (renk bantlı), potansiyometre, LDR, NTC termistör, seramik ve elektrolitik kondansatör, bobin, sigorta, transformatör |
| Yarı iletken | Diyot, Schottky, zener, LED (6 renk), RGB LED, köprü diyot, NPN/PNP transistör, N-MOSFET |
| Entegre | 555 zamanlayıcı, LM358 op-amp, 74HC00/08/32/86/04 mantık kapıları, 74HC595 kaydırma yazmacı, 7805 ve AMS1117 regülatör, PC817 optokuplör |
| Modüller | Servo (SG90), 16×2 / 20×4 LCD (I2C), HC-SR04 mesafe, DHT11/22 sıcaklık-nem, PIR hareket, NeoPixel şerit/halka, joystick, step motor (28BYJ-48 + ULN2003), toprak nem sensörü |
| Giriş / Çıkış | Anahtar, buton, röle, ampul, DC motor, buzzer (sesli), 7 segment gösterge |
| Ölçü | Osiloskop (2 kanal, büyük ekran, Vpp/frekans), sinyal jeneratörü, multimetre (V⎓, V∿, A, Ω, süreklilik), ampermetre, voltmetre, mantık probu |
| Montaj | Breadboard (yarım / tam) — parçaları deliklere sürükleyince bacaklar otomatik takılır |
| Kartlar | Arduino Uno, Arduino Nano, ESP32 DevKit, Raspberry Pi 4, Raspberry Pi Pico |

### Gerçekçi simülasyon

- Düğüm gerilimi analizi (Ohm + Kirchhoff). Diyot, LED, transistör ve MOSFET için Newton-Raphson; kondansatör ve bobin için zaman adımlı çözüm.
- LED seri direnç olmadan **yanar**, elektrolitik kondansatör ters bağlanınca **patlar**, sigorta **atar**, ampul aşırı güçte **yanar**, direnç ısınır.
- Kablolarda akım parçacıkları, gerilime göre renklendirme, duraklatma / hızlandırma (0,1×–10×) ve sıfırlama.

### Kartları kodla programlama

- **Arduino Uno / Nano / ESP32:** Arduino C/C++ — `setup()`, `loop()`, `pinMode`, `digitalWrite/Read`, `analogWrite/Read`, `delay`, `millis`, `tone`, `map`, `pulseIn`, `shiftOut`, `Serial.print/println/printf`, diziler, fonksiyonlar, `switch`, `#define`. Kütüphaneler: `Servo`, `LiquidCrystal_I2C`, `DHT`, `Adafruit_NeoPixel`, `Stepper`, `Wire`.
- **Raspberry Pi 4:** Python — `RPi.GPIO` (BCM/BOARD, PWM), `gpiozero` (`LED`, `PWMLED`, `Button`, `Buzzer`, `Servo`, `AngularServo`, `DistanceSensor`, `MotionSensor`), `RPLCD`, `adafruit_dht`, `time.sleep`.
- **Raspberry Pi Pico:** MicroPython — `machine.Pin`, `PWM`, `ADC`, `I2C`, `dht`, `neopixel`, `i2c_lcd`, `time.sleep_ms`.
- **Seri çizici:** `Serial.println(deger)` ile yazdırılan sayılar grafik olarak çizilir (Metin / Grafik sekmesi).
- Kod düzenleyicide satır numaraları, hazır örnekler ve satır bazlı Türkçe hata mesajları; `Serial`/`print` çıktısı seri port ekranında, pin durumları canlı tabloda.
- Programlar simülasyon zamanıyla senkron çalışır: `delay(500)` gerçekten yarım saniye bekletir, LED gerçekten yanıp söner.

### Hazır projeler (34 adet)

Temel devreler; breadboard üzerinde LED, RC, transistörle motor, zener; Arduino ile Blink, trafik ışığı, buton, potansiyometre, kayan ışık, 7 segment, buzzer; Raspberry Pi/Pico ile LED, buton, servo, mesafe sensörü; entegrelerle 555 flaşör, LDR + LM358 gece lambası, AND kapısı, 74HC595 ile 8 LED, 7805 regülatör; modüllerle servo, LCD hava durumu, park sensörü, NeoPixel, step motor; ölçümle trafo + doğrultucu ve RC filtre (osiloskop).

### Dersler

Adım adım, devre üzerinde otomatik kontrol edilen 6 ders: Ohm yasası, seri/paralel, LED ve direnç, kondansatör şarjı, Arduino Blink, mantık kapıları.

### Etkileşim

- Kamerayı döndür / kaydır / yakınlaştır; parçaları sürükle, `R` ile döndür, `Del` ile sil.
- **Kablo** aracıyla uçlar, breadboard delikleri ve kart pinleri arasında kablo çek; kablo rengini seç.
- Butona basılı tut, anahtara iki kez tıkla, potansiyometre / LDR / sıcaklık kaydırıcılarıyla oyna.
- `Ctrl+S` / `Ctrl+O` ile devreyi `.devre` dosyasına kaydet / aç; çalışma her 10 saniyede otomatik kaydedilir.
- `Ctrl+Z` / `Ctrl+Y` geri al / yinele, `Ctrl+C` / `Ctrl+V` / `Ctrl+D` kopyala / yapıştır / çoğalt.
- **📐 Şema** (veya `Tab`): devrenin 2B şematik çizimi. **📷**: ekran görüntüsü. **Malzeme listesi**: kopyala veya CSV olarak kaydet.

## Windows programı (.exe)

Devre 3B, Windows için masaüstü programıdır (Electron). İki dosya üretilir:

| Dosya | Açıklama |
| --- | --- |
| `Devre3B-<sürüm>-portable.exe` | Kurulum gerektirmez; çift tıklayıp çalıştırın. |
| `Devre3B-<sürüm>-kurulum.exe` | Kurulum sihirbazı; masaüstü ve Başlat menüsü kısayolu oluşturur. |

**Hazır exe'yi almak:** GitHub'da **Actions → "Windows .exe derle"** çalışmasının sonundaki *Devre3B-windows* dosyasını indirin. `v1.0.0` gibi bir etiket gönderildiğinde exe'ler **Releases** sayfasına da eklenir.

> Exe dijital olarak imzalı olmadığı için Windows SmartScreen "Windows bilgisayarınızı korudu" uyarısı gösterebilir: **Ek bilgi → Yine de çalıştır**.

**Masaüstü özellikleri:** `Ctrl+S` ile devreyi `.devre` dosyasına kaydetme, `Ctrl+O` ile açma, `F11` tam ekran ve Türkçe menü.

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
| `src/ui/` | Malzeme kütüphanesi, kod düzenleyici, ses, 2B şema, osiloskop/seri çizici, dersler, geri al |
| `src/scene.js` | Sahne, kamera, akım animasyonu, fare etkileşimi |
| `src/main.js` | Form, paneller, araç çubuğu, kaydet/aç |
| `electron/main.cjs` | Masaüstü penceresi, Türkçe menü, dosya diyalogları |
| `electron/preload.cjs` | Arayüze güvenli kaydet/aç API'si |
| `tests/` | Çözücü, parça fiziği, yorumlayıcı ve hazır proje testleri (`node --test`) |
