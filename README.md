# Devre 3B ⚡

Girdiğiniz bilgilere göre bir **elektrik devresi oluşturan** ve bu devre üzerinde **3B olarak oynamanızı** sağlayan Windows masaüstü programı.

## Özellikler

### Malzeme kütüphanesi (35 parça)

| Kategori | Parçalar |
| --- | --- |
| Kaynaklar | Pil (AA, AAA, 9 V, CR2032, Li-ion 18650, 4×AA veya özel), ayarlı DC güç kaynağı, toprak (GND) |
| Pasif | Direnç (renk bantlı), potansiyometre, LDR (ışık sensörü), NTC termistör, seramik ve elektrolitik kondansatör, bobin, sigorta |
| Yarı iletken | Diyot (1N4007), Schottky (1N5819), zener, LED (6 renk), RGB LED, NPN (BC547) ve PNP (BC557) transistör, N-MOSFET |
| Giriş | Anahtar, buton (basılı tut), 5 V röle |
| Çıkış | Ampul, DC motor, buzzer (sesli), 7 segment gösterge |
| Ölçü | Ampermetre, voltmetre (3B ekranlı), prob ile ölçüm aracı |
| Montaj | Breadboard (yarım / tam) — parçaları deliklere sürükleyince bacaklar otomatik takılır |
| Kartlar | Arduino Uno, Arduino Nano, ESP32 DevKit, Raspberry Pi 4, Raspberry Pi Pico |

### Gerçekçi simülasyon

- Düğüm gerilimi analizi (Ohm + Kirchhoff). Diyot, LED, transistör ve MOSFET için Newton-Raphson; kondansatör ve bobin için zaman adımlı çözüm.
- LED seri direnç olmadan **yanar**, elektrolitik kondansatör ters bağlanınca **patlar**, sigorta **atar**, ampul aşırı güçte **yanar**, direnç ısınır.
- Kablolarda akım parçacıkları, gerilime göre renklendirme, duraklatma / hızlandırma (0,1×–10×) ve sıfırlama.

### Kartları kodla programlama

- **Arduino Uno / Nano / ESP32:** Arduino C/C++ — `setup()`, `loop()`, `pinMode`, `digitalWrite/Read`, `analogWrite/Read`, `delay`, `millis`, `tone`, `map`, `Serial.print/println/printf`, diziler, fonksiyonlar, `switch`, `#define`…
- **Raspberry Pi 4:** Python — `RPi.GPIO` (BCM/BOARD, PWM) ve `gpiozero` (`LED`, `PWMLED`, `Button`, `Buzzer`), `time.sleep`.
- **Raspberry Pi Pico:** MicroPython — `machine.Pin`, `PWM`, `ADC`, `time.sleep_ms`.
- Kod düzenleyicide satır numaraları, hazır örnekler ve satır bazlı Türkçe hata mesajları; `Serial`/`print` çıktısı seri port ekranında, pin durumları canlı tabloda.
- Programlar simülasyon zamanıyla senkron çalışır: `delay(500)` gerçekten yarım saniye bekletir, LED gerçekten yanıp söner.

### Hazır projeler

LED + direnç, RC şarj/deşarj, transistörle motor, zener regülatör, Arduino Blink, trafik ışığı, butonla LED, potansiyometre, kayan ışık, 7 segment sayaç, buzzer melodisi, Raspberry Pi LED ve buton, Pico Blink ve potansiyometre — hepsi breadboard üzerinde kurulu.

### Etkileşim

- Kamerayı döndür / kaydır / yakınlaştır; parçaları sürükle, `R` ile döndür, `Del` ile sil.
- **Kablo** aracıyla uçlar, breadboard delikleri ve kart pinleri arasında kablo çek; kablo rengini seç.
- Butona basılı tut, anahtara iki kez tıkla, potansiyometre / LDR / sıcaklık kaydırıcılarıyla oyna.
- `Ctrl+S` / `Ctrl+O` ile devreyi `.devre` dosyasına kaydet / aç.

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
| `src/mcu/` | Kart pin haritaları, Arduino C ve Python ayrıştırıcıları/yorumlayıcıları, örnek programlar |
| `src/models/` | Parçaların prosedürel 3B modelleri |
| `src/presets.js` | Breadboard üzerinde hazır projeler |
| `src/ui/` | Malzeme kütüphanesi, kod düzenleyici, ses |
| `src/scene.js` | Sahne, kamera, akım animasyonu, fare etkileşimi |
| `src/main.js` | Form, paneller, araç çubuğu, kaydet/aç |
| `electron/main.cjs` | Masaüstü penceresi, Türkçe menü, dosya diyalogları |
| `electron/preload.cjs` | Arayüze güvenli kaydet/aç API'si |
| `tests/` | Çözücü, parça fiziği, yorumlayıcı ve hazır proje testleri (`node --test`) |
