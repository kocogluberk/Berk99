// Wi-Fi paneli: seçili ESP32'nin sunduğu web sayfasını gösteren sanal tarayıcı ve uygulama içi MQTT aracısının
// mesaj günlüğü. Sayfa korumalı (sandbox) iframe'de çalışır; bağlantı, form ve fetch/XHR istekleri postMessage
// köprüsüyle simülasyondaki karta yönlendirilir. Dış ağa hiçbir istek çıkmaz.
import { request, parseUrl, listServers, panelPublish, DEFAULT_AP, WL } from '../mcu/wifi.js';
import { ICON } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** iframe içine enjekte edilen köprü: tıklama/form/fetch/XHR → ana pencere */
const BRIDGE = `<script>(function(){
var P=function(m){m.__arcyra=1;parent.postMessage(m,'*');};
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href');if(!h||h.charAt(0)==='#')return;e.preventDefault();P({nav:h,method:'GET'});},true);
document.addEventListener('submit',function(e){e.preventDefault();var f=e.target,q=new URLSearchParams(new FormData(f)).toString(),m=(f.getAttribute('method')||'GET').toUpperCase(),u=f.getAttribute('action')||location.pathname||'/';P(m==='POST'?{nav:u,method:'POST',body:q}:{nav:u+(q?(u.indexOf('?')<0?'?':'&')+q:''),method:'GET'});},true);
var id=0,W={};
window.addEventListener('message',function(e){var d=e.data;if(!d||!d.__arcyraRes||!W[d.id])return;W[d.id](d.r);delete W[d.id];});
var ask=function(u,m,b){return new Promise(function(res){var k=++id;W[k]=res;P({req:k,url:String(u),method:(m||'GET').toUpperCase(),body:b==null?'':String(b)});});};
window.fetch=function(u,o){o=o||{};return ask(u,o.method,o.body).then(function(r){if(!r.code)throw new TypeError(r.error||'Ağ hatası');return{ok:r.code>=200&&r.code<300,status:r.code,headers:{get:function(){return r.type;}},text:function(){return Promise.resolve(r.body||'');},json:function(){return Promise.resolve(JSON.parse(r.body||'null'));}};});};
window.XMLHttpRequest=function(){var x=this;x.readyState=0;x.status=0;x.responseText='';x.open=function(m,u){x._m=m;x._u=u;x.readyState=1;};x.setRequestHeader=function(){};x.send=function(b){ask(x._u,x._m,b).then(function(r){x.status=r.code;x.responseText=x.response=r.body||'';x.readyState=4;if(x.onreadystatechange)x.onreadystatechange();if(r.code&&x.onload)x.onload();if(!r.code&&x.onerror)x.onerror();});};};
})();<\/script>`;

export class WebPanel {
  /**
   * @param {HTMLElement} root  #net-panel bölümü
   * @param {{ getSim: () => any, t?: (s: string) => string }} opts
   */
  constructor(root, { getSim, t = (s) => s }) {
    this.root = root;
    this.getSim = getSim;
    this.t = t;
    this.tab = 'web';
    this.board = null;
    this.url = '';
    this.history = [];
    this.autoFor = null;
    this.logKey = '';
    this.$ = (s) => root.querySelector(s);
    this.$('#nt-web').addEventListener('click', () => this.setTab('web'));
    this.$('#nt-mqtt').addEventListener('click', () => this.setTab('mqtt'));
    this.$('#nb-go').addEventListener('click', () => this.go(this.$('#nb-url').value));
    this.$('#nb-url').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.go(e.target.value);
    });
    this.$('#nb-reload').addEventListener('click', () => this.url && this.go(this.url, { push: false }));
    this.$('#nb-back').addEventListener('click', () => {
      this.history.pop();
      const prev = this.history.pop();
      if (prev) this.go(prev);
    });
    this.$('#nm-send').addEventListener('click', () => this.publish());
    this.$('#nm-msg').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.publish();
    });
    this.onMessage = (e) => this.handleFrame(e);
    window.addEventListener('message', this.onMessage);
  }

  setTab(tab) {
    this.tab = tab;
    this.$('#nt-web').classList.toggle('active', tab === 'web');
    this.$('#nt-mqtt').classList.toggle('active', tab === 'mqtt');
    this.$('#net-web').hidden = tab !== 'web';
    this.$('#net-mqtt').hidden = tab !== 'mqtt';
    this.logKey = '';
    this.update(this.board);
  }

  /** Her arayüz yenilemesinde çağrılır; comp seçili kart (ya da null) */
  update(comp) {
    const sim = this.getSim();
    const isEsp = comp && comp.type === 'esp32';
    this.root.hidden = !isEsp;
    if (!isEsp) return;
    if (this.board?.id !== comp.id || this.simRef !== sim) {
      this.board = comp;
      this.simRef = sim;
      this.autoFor = null;
      this.history = [];
      this.url = '';
      this.$('#nb-frame').srcdoc = '';
    }
    const h = sim?.wifi?.hosts.get(comp.id);
    const servers = listServers(sim).filter((s) => s.board.id === comp.id);
    const st = this.$('#nb-status');
    if (!this.url) {
      if (!h || (h.status !== WL.CONNECTED && !h.ap)) {
        st.textContent = this.t(`Kart Wi-Fi'ye bağlı değil. Simülasyondaki ağ: ${DEFAULT_AP.ssid} (şifre: ${DEFAULT_AP.pass}).`);
      } else if (!servers.length) {
        st.textContent = this.t(`Kartın IP adresi ${h.ip}. Web sunucusu başlatılmadı (server.begin()).`);
      } else if (this.autoFor !== comp.id) {
        this.autoFor = comp.id;
        this.go(servers[0].url);
      }
    }
    if (this.tab === 'mqtt') this.renderLog(sim);
  }

  renderLog(sim) {
    const log = sim?.wifi?.broker.log || [];
    const key = `${log.length}:${log[log.length - 1]?.payload ?? ''}`;
    if (key === this.logKey) return;
    this.logKey = key;
    const pre = this.$('#nm-log');
    pre.textContent = log.length
      ? log
          .slice(-50)
          .map((m) => `${m.from === 'panel' ? '⇢' : '⇠'} ${m.topic}  ${m.payload}${m.retain ? '  (saklı)' : ''}  [${m.from}]`)
          .join('\n')
      : this.t('(henüz mesaj yok — kartta mqtt.publish(...) kullan ya da buradan yayınla)');
    pre.scrollTop = pre.scrollHeight;
  }

  publish() {
    const sim = this.getSim();
    const topic = this.$('#nm-topic').value.trim();
    if (!sim || !topic) return;
    panelPublish(sim, topic, this.$('#nm-msg').value);
    this.$('#nm-msg').value = '';
    this.logKey = '';
    this.renderLog(sim);
  }

  /** Göreli adresi geçerli sayfaya göre çözer */
  resolve(href) {
    const cur = parseUrl(this.url || 'http://0.0.0.0/');
    if (/^https?:\/\//i.test(href)) return href;
    if (href.startsWith('/')) return `http://${cur.ip}${cur.port === 80 ? '' : `:${cur.port}`}${href}`;
    const dir = cur.path.replace(/[^/]*$/, '');
    return `http://${cur.ip}${cur.port === 80 ? '' : `:${cur.port}`}${dir}${href}`;
  }

  async send(url, method = 'GET', body = '') {
    const sim = this.getSim();
    const u = parseUrl(url);
    if (!sim || !u) return { code: 0, error: this.t('Geçersiz adres.') };
    return request(sim, { ip: u.ip, port: u.port, path: u.path, query: u.query, method, body });
  }

  async go(url, { method = 'GET', body = '', push = true } = {}) {
    url = String(url).trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `http://${url}`;
    const u = parseUrl(url);
    if (u && !/^\d+\.\d+\.\d+\.\d+$/.test(u.ip)) {
      this.show({ code: 0, error: this.t('Bu sanal tarayıcı yalnızca simülasyondaki kartlara bağlanır (ör. 192.168.4.10). İnternete çıkmaz.') }, url);
      return;
    }
    this.$('#nb-url').value = url;
    this.$('#nb-status').textContent = this.t('Yükleniyor… (kart isteği handleClient() ile işleyecek)');
    const r = await this.send(url, method, body);
    this.url = url;
    if (push && this.history[this.history.length - 1] !== url) this.history.push(url);
    this.show(r, url);
  }

  show(r, url) {
    const frame = this.$('#nb-frame');
    const st = this.$('#nb-status');
    if (!r.code) {
      st.textContent = `${ICON.close} ${r.error}`;
      frame.srcdoc = `<body style="font:13px system-ui;color:#b91c1c;padding:12px">${esc(r.error)}</body>`;
      return;
    }
    st.textContent = `${r.code} · ${r.type || 'text/html'} · ${r.ms ?? '—'} ms · ${url}`;
    const html = /html/i.test(r.type || '') ? r.body : `<pre style="white-space:pre-wrap;font:13px ui-monospace,monospace;margin:8px">${esc(r.body)}</pre>`;
    // köprü betiği sayfanın kendi betiklerinden önce çalışsın
    frame.srcdoc = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + BRIDGE) : BRIDGE + html;
  }

  async handleFrame(e) {
    const frame = this.$('#nb-frame');
    if (e.source !== frame.contentWindow) return;
    const d = e.data;
    if (!d || !d.__arcyra) return;
    if (d.nav != null) {
      await this.go(this.resolve(d.nav), { method: d.method || 'GET', body: d.body || '' });
    } else if (d.req != null) {
      const r = await this.send(this.resolve(d.url), d.method, d.body);
      frame.contentWindow?.postMessage({ __arcyraRes: 1, id: d.req, r: { code: r.code, type: r.type, body: r.body, error: r.error } }, '*');
    }
  }
}
