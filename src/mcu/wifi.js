// Sanal Wi-Fi ağı: ESP32 kartları erişim noktasına bağlanır, IP alır, web sunucusu açar ve uygulama içi MQTT
// aracısıyla (broker) mesajlaşır. Dış ağa hiç çıkılmaz; her şey simülasyon nesnesinde (sim.wifi) tutulur.

/** Simülasyondaki hazır erişim noktası (ders ve örnek kodlar bu bilgileri kullanır) */
export const DEFAULT_AP = { ssid: 'Arcyra-WiFi', pass: 'arcyra123' };
export const CONNECT_TIME = 1.2; // sn: WiFi.begin → WL_CONNECTED
export const REQUEST_TIMEOUT = 3; // sn (simülasyon zamanı): handleClient çağrılmazsa istek zaman aşımına düşer

export const WL = { IDLE: 0, NO_SSID: 1, CONNECTED: 3, FAILED: 4, DISCONNECTED: 6 };
export const HTTP = { ANY: 0, GET: 1, POST: 3, PUT: 4, DELETE: 2 };
const METHOD_NAMES = { GET: HTTP.GET, POST: HTTP.POST, PUT: HTTP.PUT, DELETE: HTTP.DELETE };

/** Simülasyonun sanal ağını (gerekirse oluşturarak) döndürür */
export function wifiNet(sim) {
  if (!sim.wifi) {
    sim.wifi = {
      aps: [{ ...DEFAULT_AP, ip: null, rssi: -52 }],
      hosts: new Map(), // kart id → { ip, comp, servers: Map(port → server), ap }
      nextIp: 10,
      broker: makeBroker(),
      version: 0, // arayüz değişiklikleri izlesin diye
    };
  }
  return sim.wifi;
}

/** Bir kartın ağ kaydı */
export function hostOf(sim, comp) {
  const net = wifiNet(sim);
  let h = net.hosts.get(comp.id);
  if (!h) net.hosts.set(comp.id, (h = { ip: null, comp, servers: new Map(), ap: null, status: WL.IDLE }));
  return h;
}

/** IP adresine sahip, ağa bağlı kart */
export function hostByIp(sim, ip) {
  if (!sim?.wifi) return null;
  for (const h of sim.wifi.hosts.values()) if (h.ip === ip && (h.status === WL.CONNECTED || h.ap)) return h;
  return null;
}

/** Ağdaki web sunucuları (arayüzün adres önerileri için) */
export function listServers(sim) {
  if (!sim?.wifi) return [];
  const out = [];
  for (const h of sim.wifi.hosts.values()) {
    if (!h.ip || !(h.status === WL.CONNECTED || h.ap)) continue;
    for (const [port, s] of h.servers) if (s.started) out.push({ ip: h.ip, port, board: h.comp, url: port === 80 ? `http://${h.ip}/` : `http://${h.ip}:${port}/` });
  }
  return out;
}

export function allocIp(sim) {
  const net = wifiNet(sim);
  return `192.168.4.${net.nextIp++}`;
}

/** "a=1&b=x%20y" → { a: '1', b: 'x y' } */
export function parseQuery(q) {
  const out = {};
  if (!q) return out;
  for (const part of String(q).split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    const k = decode(i < 0 ? part : part.slice(0, i));
    out[k] = i < 0 ? '' : decode(part.slice(i + 1));
  }
  return out;
}

function decode(s) {
  try {
    return decodeURIComponent(s.replace(/\+/g, ' '));
  } catch {
    return s;
  }
}

/** "http://192.168.4.10:80/led?x=1" → { ip, port, path, query } */
export function parseUrl(url) {
  const m = /^(?:https?:\/\/)?([^/:?#]+)(?::(\d+))?([^?#]*)(?:\?([^#]*))?/.exec(String(url).trim());
  if (!m) return null;
  return { ip: m[1], port: m[2] ? Number(m[2]) : 80, path: m[3] || '/', query: m[4] || '' };
}

/**
 * Bir kartın web sunucusuna HTTP isteği gönderir. İstek, taslak handleClient() çağırdığında işlenir.
 * Dönen Promise { code, type, body, headers, ms } ya da { code: 0, error } ile çözülür.
 */
export function request(sim, { ip, port = 80, method = 'GET', path = '/', query = '', body = '' }) {
  return new Promise((resolve) => {
    const h = hostByIp(sim, ip);
    if (!h) return resolve({ code: 0, error: `${ip} adresine ulaşılamadı: bu IP'de Wi-Fi'ye bağlı bir kart yok.` });
    const s = h.servers.get(port);
    if (!s || !s.started) return resolve({ code: 0, error: `${ip}:${port} bağlantıyı reddetti: kartta bu portta başlatılmış bir web sunucusu yok (server.begin()).` });
    const params = { ...parseQuery(query) };
    const m = String(method).toUpperCase();
    if (m === 'POST' && body) {
      if (/^[^=&\s]+=/.test(body)) Object.assign(params, parseQuery(body));
      params.plain = body;
    }
    s.queue.push({ method: METHOD_NAMES[m] ?? HTTP.GET, methodName: m, path: path || '/', params, body, t0: sim.time, resolve });
    wifiNet(sim).version++;
  });
}

/** Süresi geçen istekleri zaman aşımıyla bitirir (kart tick'inden çağrılır) */
export function expireRequests(sim) {
  if (!sim.wifi) return;
  for (const h of sim.wifi.hosts.values()) {
    for (const s of h.servers.values()) {
      while (s.queue.length && sim.time - s.queue[0].t0 > REQUEST_TIMEOUT) {
        const r = s.queue.shift();
        r.resolve({ code: 0, error: 'Zaman aşımı: kart isteği yanıtlamadı. loop() içinde server.handleClient() çağrılıyor mu?' });
      }
    }
  }
}

// ---------------------------------------------------------------- MQTT aracısı

/** MQTT konu filtresi eşleşmesi (+ tek seviye, # kalan her şey) */
export function topicMatch(filter, topic) {
  const f = String(filter).split('/');
  const t = String(topic).split('/');
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return true;
    if (i >= t.length) return false;
    if (f[i] !== '+' && f[i] !== t[i]) return false;
  }
  return f.length === t.length;
}

function makeBroker() {
  const clients = new Map(); // istemci kimliği → { topics: Set, inbox: [], board }
  const retained = new Map();
  const log = [];
  const broker = {
    clients,
    retained,
    log,
    connect(id, board) {
      const old = clients.get(id);
      const c = { topics: old?.topics || new Set(), inbox: [], board };
      clients.set(id, c);
      return c;
    },
    disconnect(id) {
      clients.delete(id);
    },
    subscribe(id, filter) {
      const c = clients.get(id);
      if (!c) return false;
      c.topics.add(filter);
      for (const [t, m] of retained) if (topicMatch(filter, t)) c.inbox.push({ topic: t, payload: m });
      return true;
    },
    unsubscribe(id, filter) {
      clients.get(id)?.topics.delete(filter);
    },
    publish(topic, payload, from = 'panel', retain = false) {
      const msg = String(payload);
      log.push({ topic: String(topic), payload: msg, from, retain: !!retain });
      if (log.length > 200) log.splice(0, log.length - 200);
      if (retain) {
        if (msg === '') retained.delete(topic);
        else retained.set(topic, msg);
      }
      for (const [id, c] of clients) {
        if (id === from) continue; // kendi yayınını almasın (çoğu istemcide yerel yankı yok)
        for (const f of c.topics) {
          if (topicMatch(f, topic)) {
            if (c.inbox.length < 50) c.inbox.push({ topic: String(topic), payload: msg });
            break;
          }
        }
      }
      broker.version = (broker.version || 0) + 1;
      return true;
    },
  };
  return broker;
}

/** Arayüzden MQTT mesajı yayınlar */
export function panelPublish(sim, topic, payload, retain = false) {
  return wifiNet(sim).broker.publish(topic, payload, 'panel', retain);
}
