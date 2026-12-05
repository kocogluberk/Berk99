# Ayla — CS 1.6 için düşük poligonlu kadın oyuncu modeli

![önizleme](output/preview.png)

| Özellik | Değer | CS 1.6 / GoldSrc sınırı |
|---|---|---|
| Üçgen | 1322 | orijinal modeller ~700–1000, pratik üst sınır ~2000 |
| Vertex | 701 | 2048 |
| Doku | 512×512, 8-bit (256 renk) BMP, tek doku | 512×512, 8-bit |
| Ağırlık | vertex başına tek kemik | GoldSrc zorunluluğu |
| Boy | 70 birim (ayak z = −36) | oyuncu hull'ı 72 birim |

## Dosyalar

- `build_model.py` — modeli ve dokuyu üreten betik (Python 3, `numpy` + `Pillow`)
- `output/ayla.smd` — studiomdl için referans mesh
- `output/ayla.bmp` — doku
- `output/ayla.obj / .mtl / .png` — Blender, MilkShape vb. için
- `output/ayla_test.qc` — HLMV'de bakmak için animasyonsuz test derlemesi

## Oyuna alma

Depodaki `ayla.smd` yaklaşık bir dahili iskeletle üretildi: kemik adları CS 1.6 ile aynı,
ama kemik açıları orijinal değil. Orijinal animasyonlarla doğru çalışması için modeli
kendi oyun dosyalarınızdaki iskelete oturtmanız gerekir:

1. Crowbar ile bir oyuncu modelini decompile edin (ör. `cstrike/models/player/arctic/arctic.mdl`).
2. Çıkan referans SMD'yi betiğe verin:
   `python3 build_model.py --skeleton arctic_reference.smd`
   Betik eklem konumlarını o iskeletten okur, gövdeyi ona göre kurar ve SMD'yi o iskeletle yazar.
3. `output/ayla.smd` ve `output/ayla.bmp` dosyalarını decompile klasörüne kopyalayın.
4. Decompile edilen `.qc` içinde gövde satırını `$body "body" "ayla"` yapın
   (animasyon, hitbox ve bodygroup satırlarına dokunmayın).
5. `studiomdl` ile derleyin, çıkan `.mdl` dosyasını değiştirdiğiniz modelin adıyla
   `cstrike/models/player/<ad>/<ad>.mdl` konumuna koyun.

Model HLMV'de ters-yüz görünürse `--flip-winding` ile yeniden üretin.

## Durum

Mesh, doku ve SMD çıktısı bu ortamda üretildi ve yazılımsal render ile kontrol edildi.
`studiomdl` (Windows aracı) ve oyun dosyaları burada olmadığı için `.mdl` derlemesi ve
oyun içi test **yapılmadı**.
