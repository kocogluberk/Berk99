import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // içerik paketi (content/, yüzlerce MB) izlenmesin; geliştirmede /content/... olarak sunulur
  server: { watch: { ignored: ['**/content/**', '**/release/**'] } },
  // yazı tipleri (≤ 90 KB) CSS'e gömülür: tek dosyalık önizleme ve çevrimdışı exe aynı görünür
  // INLINE=1: tek dosyalık önizleme için tembel parçalar ana dosyaya gömülür
  build: {
    chunkSizeWarningLimit: 1000,
    assetsInlineLimit: 90 * 1024,
    rollupOptions: process.env.INLINE ? { output: { inlineDynamicImports: true } } : {},
  },
});
