// İçindekiler şeridi: okunan bölümün başlığını işaretler (el kitabı, soru bankası, tamir).

/** Kaydırma konumuna göre okunan bölümün sırası: üst kenarı `line` çizgisini geçmiş son bölüm. */
export function currentSection(tops, line) {
  let k = 0;
  tops.forEach((t, i) => {
    if (t <= line) k = i;
  });
  return k;
}

/**
 * @param nav içindekiler öğesi (düğmeleri sırayla bölümlere karşılık gelir)
 * @param targets bölüm öğeleri (düğmelerle aynı sırada)
 * @param onChange okunan bölüm değişince (sıra)
 */
export function spyToc(nav, targets, onChange) {
  const btns = [...nav.querySelectorAll('button')];
  const list = targets.filter(Boolean);
  if (!btns.length || btns.length !== list.length) return;
  let wait = false;
  let last = -1;
  const run = () => {
    wait = false;
    if (!nav.isConnected) {
      document.removeEventListener('scroll', onScroll, true);
      return;
    }
    const k = currentSection(list.map((el) => el.getBoundingClientRect().top), 160);
    if (k === last) return;
    last = k;
    onChange?.(k);
    btns.forEach((b, i) => {
      b.classList.toggle('on', i === k);
      if (i === k) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    // şerit kendi içinde kayıyorsa işaretli başlık görünür kalsın (sayfayı kaydırmadan)
    const b = btns[k];
    if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = k ? b.offsetLeft - nav.offsetLeft - 20 : 0;
    if (nav.scrollHeight > nav.clientHeight + 4) nav.scrollTop = b.offsetTop - nav.offsetTop - nav.clientHeight / 2;
  };
  const onScroll = () => {
    if (wait) return;
    wait = true;
    requestAnimationFrame(run);
  };
  document.addEventListener('scroll', onScroll, true); // kaydırma kabarcıklanmaz: yakalama aşamasında dinle
  run();
}
