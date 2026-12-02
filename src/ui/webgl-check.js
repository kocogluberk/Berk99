// 3B sahne WebGL ister. Yoksa (ekran kartı sürücüsü engelli, donanım hızlandırma kapalı, çok eski cihaz)
// uygulama boş ve sessiz kalmasın: ne yapılacağını anlatan bir pencere göster ve başlatmayı durdur.
export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

if (typeof document !== 'undefined' && !hasWebGL()) {
  const en = (() => {
    try {
      return localStorage.getItem('devre3b.lang') === 'en';
    } catch {
      return false;
    }
  })();
  const box = document.createElement('div');
  box.id = 'nogl';
  box.setAttribute('role', 'alert');
  box.innerHTML = en
    ? `<div><h2>3D view could not start</h2><p>Circuit 3D needs <b>WebGL</b> (3D graphics), which is not available on this device or browser.</p><ul><li>Turn on <b>hardware acceleration</b> in your browser settings.</li><li>Update your graphics card driver.</li><li>Try an up-to-date Chrome, Edge or Firefox.</li></ul><button type="button" onclick="location.reload()">Try again</button></div>`
    : `<div><h2>3B görünüm başlatılamadı</h2><p>Devre 3B, bu cihazda ya da tarayıcıda bulunmayan <b>WebGL</b> (3B grafik) desteğine ihtiyaç duyar.</p><ul><li>Tarayıcı ayarlarından <b>donanım hızlandırmayı</b> aç.</li><li>Ekran kartı sürücüsünü güncelle.</li><li>Güncel Chrome, Edge ya da Firefox ile dene.</li></ul><button type="button" onclick="location.reload()">Tekrar dene</button></div>`;
  document.body.appendChild(box);
  throw new Error('WebGL yok: 3B sahne başlatılamadı');
}
