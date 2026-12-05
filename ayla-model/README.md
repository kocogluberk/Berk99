# Ayla — yüksek poligonlu kadın karakter modeli (Blender)

![önizleme](output/preview.png)

| Özellik | Değer |
|---|---|
| Poligon (modifier'lar değerlendirilince) | 7.121.088 dörtgen (≈14,2 milyon üçgen) |
| Vertex | 7.122.142 |
| Taban mesh | 148.356 üçgen |
| Haritalar | 2048×2048 renk (PNG) + 2048×2048 yükseklik (16-bit PNG) |
| Boy | 70 birim |

## Nasıl kurulu

`output/ayla.blend` içinde taban mesh'in üzerinde iki modifier var:

1. **Subdivision** (Simple, 3 seviye) — her üçgeni 48 dörtgene böler.
2. **Displace** — yükseklik haritasıyla gerçek geometri detayı ekler
   (yelek kalınlığı ve şeritleri, kumaş kıvrımları, dizlik, cepler, saç telleri, yüz hatları).

Dosya küçük kalsın diye modifier'lar uygulanmadan kaydedildi ve görünüm seviyesi 1'de bırakıldı
(render seviyesi 3). Tam yoğunluğu görünümde görmek için Subdivision → *Levels Viewport* değerini 3 yapın.

Modifier'ları uygulanmış, 7,1 milyon poligonu gerçek mesh olarak içeren dosya ~310 MB tutuyor;
GitHub'ın 100 MB sınırını aştığı için depoda yok. Üretmek için:

```
blender -b -P build_blender.py -- --apply ayla_applied.blend
```

(~11 GB bellek ve birkaç dakika gerekir. `pip install bpy numpy` sonrası `python3 build_blender.py ...` da çalışır.)
Daha fazla poligon için `--res` veya `--levels` değerini artırın.

## Dosyalar

- `build_blender.py` — modeli, haritaları, `.blend` dosyasını ve render'ı üreten Blender betiği
- `output/ayla.blend` — mesh, modifier'lar, iskelet, ağırlıklar, malzeme
- `output/ayla_color.png`, `output/ayla_height.png` — renk ve yükseklik haritaları (`.blend` bunlara göreli yolla bağlı)
- `output/preview.png` — Cycles render (tam yoğunlukta)

## Sınırlar

- Model, gövde parçalarının (gövde, kol, bacak, kafa…) iç içe geçtiği ayrı kabuklardan oluşur; tek parça, su geçirmez bir mesh değildir.
- Poligon sayısı yüksek, ama detay prosedürel yükseklik haritasından geliyor; elle heykel edilmiş bir karakterin anatomik inceliğinde değil.
