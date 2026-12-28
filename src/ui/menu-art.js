// Menü görselleri: `npm run menu-art` ile uygulamanın 3B modellerinden önceden üretilen küçük resimler.
// Ad: dev-<cihaz>, lvl-<seviye>, hb-<bölüm>, rp-<arıza>, tool-<araç>, part-<parça türü>

export const artUrl = (name) => new URL(`../assets/menu/${name}.webp`, import.meta.url).href;

/** Kart görseli (yanında adı yazdığı için ekran okuyucudan gizli) */
export const art = (name, cls = '') => `<span class="art ${cls}" aria-hidden="true"><img src="${artUrl(name)}" alt="" loading="lazy" decoding="async" draggable="false"></span>`;
