import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // yazı tipleri (≤ 90 KB) CSS'e gömülür: tek dosyalık önizleme ve çevrimdışı exe aynı görünür
  build: { chunkSizeWarningLimit: 1000, assetsInlineLimit: 90 * 1024 },
});
