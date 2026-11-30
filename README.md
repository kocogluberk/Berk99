# Devre 3B ⚡

Girdiğiniz bilgilere göre bir **elektrik devresi oluşturan** ve bu devre üzerinde **3B olarak oynamanızı** sağlayan Windows masaüstü programı.

## Özellikler

- **Form ile devre oluşturma:** gerilim, pilin iç direnci, bağlantı şekli (seri / paralel / karma), anahtar ve bileşen listesi (direnç, ampul, motor; direnç ve anma gücü değerleriyle).
- **Gerçek hesaplama:** devre düğüm gerilimi yöntemiyle (Ohm + Kirchhoff) çözülür. Her bileşenin gerilimi, akımı ve gücü; toplam akım ve eşdeğer direnç gösterilir.
- **3B sahne (Three.js):**
  - Döndür, kaydır, yakınlaştır.
  - Kablolarda akımı gösteren hareketli parçacıklar; hız akımla orantılı.
  - Ampuller güce göre parlar, anma gücünün 2 katı aşılırsa **yanar**. Motor pervanesi akımla döner. Aşırı yüklenen direnç kızarır.
  - Dirençlerin renk bantları gerçek değerine göre çizilir.
- **Etkileşim:**
  - Bileşenleri sürükleyip taşıyın, kablolar takip eder. `R` ile döndürün, `Del` ile silin.
  - Anahtara iki kez tıklayarak açın/kapatın.
  - Araç çubuğundan yeni bileşen ekleyin, **Kablo çek** aracıyla istediğiniz gibi bağlayın (boş tahtaya tıklamak köşe noktası oluşturur).
  - **Voltmetre** ile iki nokta arasındaki gerilimi ölçün.
  - Sağ panelden değerleri (kaydırıcılarla) değiştirin; sonuçlar anında güncellenir.
  - "Gerilim rengi" ile kabloları potansiyele göre renklendirin (mavi 0 V → kırmızı yüksek).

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
| `src/circuit.js` | Devre modeli, MNA çözücü, formdan devre yerleşimi üretme |
| `src/models.js` | Bileşenlerin prosedürel 3B modelleri |
| `src/scene.js` | Sahne, kamera, akım animasyonu, fare etkileşimi |
| `src/main.js` | Form, paneller, araç çubuğu, kaydet/aç |
| `electron/main.cjs` | Masaüstü penceresi, Türkçe menü, dosya diyalogları |
| `electron/preload.cjs` | Arayüze güvenli kaydet/aç API'si |
| `tests/` | Çözücü birim testleri (`node --test`) |
