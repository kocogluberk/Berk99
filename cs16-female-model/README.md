# Ayla — CS 1.6 için düşük poligonlu kadın oyuncu modeli

![önizleme](output/preview.png)

| Özellik | Değer | CS 1.6 / GoldSrc sınırı |
|---|---|---|
| Üçgen | 1780 | orijinal modeller ~700–1000, pratik üst sınır ~2000 |
| Vertex | 934 | 2048 |
| Doku | 512×512, 8-bit (256 renk) BMP, tek doku | 512×512, 8-bit |
| Ağırlık | vertex başına tek kemik | GoldSrc zorunluluğu |
| Boy | 70 birim (ayak z = −36) | oyuncu hull'ı 72 birim |

## Nasıl üretildi

Model Blender ile (5.3, `bpy`) betikten kurulur:

1. Düşük poligonlu oyun mesh'i ve aynı formun ~26 bin üçgenlik yüksek poligonlu kopyası oluşturulur.
2. Renk ve yükseklik haritaları boyanır; yüksek poligon yükseklik haritasıyla şekillenir
   (yelek kalınlığı, kumaş kıvrımları, dizlik, saç telleri, yüz hatları).
3. Cycles ile yüksek poligondan düşük poligona ışık ve ortam gölgesi bake edilir.
4. Bake renkle birleştirilip 512×512 8-bit BMP'ye indirilir; iskelet ve ağırlıklar atanır.

Yeniden üretmek için: `blender -b -P build_blender.py`
(veya `pip install bpy numpy` sonrası `python3 build_blender.py`).

## Dosyalar

- `build_blender.py` — Blender betiği
- `output/ayla.blend` — oyun mesh'i, iskelet, ağırlıklar, doku ve gizli yüksek poligon
- `output/ayla.smd` — studiomdl için referans mesh
- `output/ayla.bmp` — doku
- `output/ayla.obj / .mtl / .png` — diğer programlar için
- `output/ayla_test.qc` — HLMV'de bakmak için animasyonsuz test derlemesi

## Oyuna alma

Depodaki `ayla.smd` yaklaşık bir dahili iskeletle üretildi: kemik adları CS 1.6 ile aynı,
ama kemik açıları orijinal değil. Orijinal animasyonlarla doğru çalışması için modeli
kendi oyun dosyalarınızdaki iskelete oturtmanız gerekir:

1. Crowbar ile bir oyuncu modelini decompile edin (ör. `cstrike/models/player/arctic/arctic.mdl`).
2. Çıkan referans SMD'yi betiğe verin:
   `blender -b -P build_blender.py -- --skeleton arctic_reference.smd`
   Betik eklem konumlarını o iskeletten okur, gövdeyi ona göre kurar ve SMD'yi o iskeletle yazar.
3. `output/ayla.smd` ve `output/ayla.bmp` dosyalarını decompile klasörüne kopyalayın.
4. Decompile edilen `.qc` içinde gövde satırını `$body "body" "ayla"` yapın
   (animasyon, hitbox ve bodygroup satırlarına dokunmayın).
5. `studiomdl` ile derleyin, çıkan `.mdl` dosyasını değiştirdiğiniz modelin adıyla
   `cstrike/models/player/<ad>/<ad>.mdl` konumuna koyun.

Model HLMV'de ters-yüz görünürse `--flip-winding` ile yeniden üretin.

## Durum

Mesh, doku, `.blend` ve SMD çıktısı bu ortamda üretildi ve Cycles render ile kontrol edildi.
`studiomdl` (Windows aracı) ve oyun dosyaları burada olmadığı için `.mdl` derlemesi ve
oyun içi test **yapılmadı**.
