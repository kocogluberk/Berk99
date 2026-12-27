// Telefon düzeni: sol ray alttaki sekme çubuğuna, sol ve sağ paneller alttan kayan sayfalara (sheet) dönüşür.
// Tablet ve masaüstünde hiçbir şey değişmez (yalnız CSS ile daha geniş dokunma alanları).
const PHONE = '(max-width: 700px)';
const MAIN_TABS = ['tab-lib', 'tab-presets', 'tab-lessons'];

export function initMobileLayout() {
  const mq = matchMedia(PHONE);
  const body = document.body;
  const rail = document.getElementById('rail');
  const setup = document.getElementById('setup');
  const info = document.getElementById('info');
  let open = null; // 'setup' | 'info' | null
  let autoInfo = false;

  // sağ panel (seçili parça, analiz) için ek sekme
  const infoBtn = document.createElement('button');
  infoBtn.type = 'button';
  infoBtn.id = 'tab-info';
  infoBtn.className = 'phone-only';
  infoBtn.title = 'Seçili parça ve devre analizi';
  infoBtn.innerHTML = `<svg class="ico" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><rect x="2" y="2" width="12" height="12" rx="2.5"/><path d="M5 6h6M5 8.5h6M5 11h3.5"/></svg><span class="btxt">Özellikler</span>`;
  rail.querySelector('.rail-group.tabs')?.appendChild(infoBtn) ?? rail.appendChild(infoBtn);

  // alt çubukta yalnız en çok kullanılanlar; gerisi "Daha fazla" menüsünde
  const tabsBox = rail.querySelector('.rail-group.tabs');
  const extra = [...rail.querySelectorAll('.rail-group.tabs button[role="tab"]')].filter((b) => !MAIN_TABS.includes(b.id) && b.id !== 'tab-form');
  const moreBtn = document.createElement('button');
  moreBtn.type = 'button';
  moreBtn.id = 'tab-more';
  moreBtn.className = 'phone-only';
  moreBtn.setAttribute('aria-haspopup', 'menu');
  moreBtn.setAttribute('aria-expanded', 'false');
  moreBtn.innerHTML = `<svg class="ico" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="currentColor"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg><span class="btxt">Daha fazla</span>`;
  tabsBox?.appendChild(moreBtn);
  const more = document.createElement('div');
  more.id = 'nav-more';
  more.setAttribute('role', 'menu');
  more.hidden = true;
  for (const b of extra) {
    const m = document.createElement('button');
    m.type = 'button';
    m.setAttribute('role', 'menuitem');
    m.innerHTML = b.innerHTML;
    m.addEventListener('click', () => {
      toggleMore(false);
      b.click();
    });
    more.appendChild(m);
  }
  document.body.appendChild(more);
  function toggleMore(on) {
    more.hidden = !on;
    moreBtn.setAttribute('aria-expanded', String(on));
    if (on) extra.forEach((b, i) => more.children[i].classList.toggle('active', b.classList.contains('active') && open === 'setup'));
  }
  document.addEventListener('pointerdown', (e) => {
    if (!more.hidden && !more.contains(e.target) && !moreBtn.contains(e.target)) toggleMore(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !more.hidden) toggleMore(false);
  });

  for (const panel of [setup, info]) {
    const grip = document.createElement('button');
    grip.type = 'button';
    grip.className = 'sheet-grip phone-only';
    grip.setAttribute('aria-label', 'Paneli kapat');
    grip.addEventListener('click', () => close());
    panel.prepend(grip);
  }

  // Android yatay düzeninde (.aland) telefon sayfaları kullanılmaz
  const isPhone = () => mq.matches && !document.documentElement.classList.contains('aland');

  function apply() {
    body.classList.toggle('layout-phone', isPhone());
    body.classList.toggle('sheet-open', !!open && isPhone());
    setup.classList.toggle('sheet-on', open === 'setup');
    info.classList.toggle('sheet-on', open === 'info');
    info.classList.toggle('peek', open === 'info' && autoInfo);
    infoBtn.classList.toggle('active', open === 'info');
    moreBtn.classList.toggle('active', open === 'setup' && extra.some((b) => b.classList.contains('active')));
    rail.classList.toggle('sheet-closed', open !== 'setup');
    rail.classList.toggle('info-open', open === 'info');
    // sahne boyutu değişmez (sayfalar üstte kayar) ama tuval yeniden ölçülsün
    window.dispatchEvent(new Event('resize'));
  }

  function show(which, { auto = false } = {}) {
    if (!isPhone()) return;
    open = which;
    autoInfo = auto && which === 'info';
    apply();
  }
  function close() {
    open = null;
    autoInfo = false;
    apply();
  }

  // ray sekmesine dokunma: aynı sekme açıksa kapat, değilse aç (sekme değişimini main.js yapar)
  let wasActive = false;
  rail.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button[role="tab"]');
      wasActive = !!b && b.classList.contains('active');
    },
    true,
  );
  rail.addEventListener('click', (e) => {
    if (!isPhone()) return;
    const b = e.target.closest('button');
    if (!b) return;
    if (b === moreBtn) return toggleMore(more.hidden);
    toggleMore(false);
    if (b === infoBtn) return open === 'info' ? close() : show('info');
    if (b.getAttribute('role') !== 'tab') return; // çizim araçları paneli açmaz
    if (wasActive && open === 'setup') close();
    else show('setup');
  });

  window.addEventListener('devre:close-sheet', close);
  // sayfa açıkken sahneye dokunmak sayfayı kapatır
  document.getElementById('viewport').addEventListener('pointerdown', () => {
    if (isPhone() && open === 'setup') close();
  });
  mq.addEventListener('change', () => {
    if (!isPhone()) open = null;
    apply();
  });
  apply();

  return {
    isPhone,
    close,
    /** parça seçilince özellikleri kendiliğinden aç; seçim kalkınca kendiliğinden açılanı kapat */
    onSelect(sel) {
      if (!isPhone()) return;
      if (sel && sel.kind !== 'multi' && open !== 'setup') show('info', { auto: open !== 'info' });
      else if (!sel && autoInfo) close();
    },
    openSetup() {
      show('setup');
    },
    openInfo() {
      if (isPhone()) show('info');
    },
    /** sahneye bir şey eklendi / proje yüklendi: sahneyi göster */
    revealStage() {
      if (isPhone() && open === 'setup') close();
    },
  };
}
