# Devre 3B ⚡

Girdiğiniz bilgilere göre bir **elektrik devresi oluşturan** ve bu devre üzerinde **3B olarak oynamanızı** sağlayan web uygulaması.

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

## Çalıştırma

```bash
npm install
npm run dev      # geliştirme sunucusu: http://localhost:5173
npm run build    # dist/ klasörüne statik derleme
npm test         # devre çözücü testleri
```

`dist/` klasörü herhangi bir statik barındırma hizmetine (GitHub Pages, Netlify vb.) yüklenebilir.

## Proje yapısı

| Dosya | Görev |
| --- | --- |
| `src/circuit.js` | Devre modeli, MNA çözücü, formdan devre yerleşimi üretme |
| `src/models.js` | Bileşenlerin prosedürel 3B modelleri |
| `src/scene.js` | Sahne, kamera, akım animasyonu, fare etkileşimi |
| `src/main.js` | Form, paneller, araç çubuğu |
| `tests/` | Çözücü birim testleri (`node --test`) |
