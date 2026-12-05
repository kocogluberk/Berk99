// ESP32 Wi-Fi: sanal ağ, WebServer, MQTT (PubSubClient) ve ham metin desteği
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { request, panelPublish, listServers, topicMatch, parseUrl, parseQuery, DEFAULT_AP } from '../src/mcu/wifi.js';
import { parseC } from '../src/mcu/cparser.js';

const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};

function esp(codes) {
  const c = new Circuit();
  const boards = codes.map((code, i) => c.addComponent('esp32', { code }, { x: -12 + i * 24, z: 0 }));
  const s = new Simulation(c);
  const st = (b) => s.states.get(b.id);
  const out = (b = boards[0]) => {
    assert.equal(st(b).error, null, st(b).error && `${st(b).error.message} (satır ${st(b).error.line})`);
    return st(b).serial.join('');
  };
  const pin = (g, b = boards[0]) => st(b).pins.get(g)?.value ?? 0;
  /** isteği gönderir, simülasyonu yanıt gelene kadar ilerletir */
  const get = async (ip, path, opts = {}) => {
    let res = null;
    request(s, { ip, path, ...opts }).then((r) => (res = r));
    for (let k = 0; k < 60 * 5 && !res; k++) {
      s.advance(1 / 60);
      await Promise.resolve();
    }
    return res;
  };
  return { c, s, boards, out, pin, get, run: (sec) => steps(s, sec) };
}

const CONNECT = `
#include <WiFi.h>
void setup() {
  Serial.begin(115200);
  WiFi.begin("${DEFAULT_AP.ssid}", "${DEFAULT_AP.pass}");
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println();
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
}
void loop() {}
`;

const WEB_LED = `
#include <WiFi.h>
#include <WebServer.h>
WebServer server(80);
const int LED = 2;
const char SAYFA[] PROGMEM = R"html(<!DOCTYPE html>
<html><body><h1>LED</h1><a href="/on">AC</a> <a href="/off">KAPA</a></body></html>)html";
void anaSayfa() { server.send(200, "text/html", SAYFA); }
void yak() { digitalWrite(LED, HIGH); server.send(200, "text/plain", "LED acik"); }
void sondur() { digitalWrite(LED, LOW); server.send(200, "text/plain", "LED kapali"); }
void ayarla() {
  int v = server.arg("v").toInt();
  digitalWrite(LED, v ? HIGH : LOW);
  server.send(200, "text/plain", "v=" + String(v));
}
void yok() { server.send(404, "text/plain", "Yok: " + server.uri()); }
void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin("${DEFAULT_AP.ssid}", "${DEFAULT_AP.pass}");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());
  server.on("/", anaSayfa);
  server.on("/on", yak);
  server.on("/off", sondur);
  server.on("/set", HTTP_POST, ayarla);
  server.onNotFound(yok);
  server.begin();
}
void loop() { server.handleClient(); }
`;

test('Wi-Fi: doğru şifreyle ~1,2 sn sonra bağlanır ve IP alır', () => {
  const x = esp([CONNECT]);
  x.run(0.8);
  assert.doesNotMatch(x.out(), /IP:/);
  x.run(1.5);
  assert.match(x.out(), /IP: 192\.168\.4\.\d+/);
});

test('Wi-Fi: yanlış ağ adı ve yanlış şifre açıklayıcı uyarı verir', () => {
  const bad = esp([CONNECT.replace(DEFAULT_AP.pass, 'yanlis')]);
  bad.run(2);
  assert.match(bad.out(), /şifresi yanlış/);
  assert.doesNotMatch(bad.out(), /IP:/);
  const nossid = esp([CONNECT.replace(DEFAULT_AP.ssid, 'EvAgi')]);
  nossid.run(2);
  assert.match(nossid.out(), /'EvAgi' adlı ağ bulunamadı/);
});

test('ham metin R"( )" ve PROGMEM ayrıştırılır', () => {
  const p = parseC('const char S[] PROGMEM = R"x(a "b"\n(c))x"; void setup(){} void loop(){}');
  assert.ok(p);
});

test('WebServer: sayfa, işleyiciler, POST argümanı ve 404', async () => {
  const x = esp([WEB_LED]);
  x.run(2);
  const ip = x.out().trim().split('\n').pop().trim();
  assert.match(ip, /^192\.168\.4\.\d+$/);
  assert.deepEqual(listServers(x.s).map((v) => v.ip), [ip]);
  const home = await x.get(ip, '/');
  assert.equal(home.code, 200);
  assert.match(home.body, /<a href="\/on">AC<\/a>/);
  assert.equal(x.pin(2), 0);
  const on = await x.get(ip, '/on');
  assert.equal(on.body, 'LED acik');
  assert.equal(x.pin(2), 1);
  await x.get(ip, '/off');
  assert.equal(x.pin(2), 0);
  const post = await x.get(ip, '/set', { method: 'POST', body: 'v=1' });
  assert.equal(post.body, 'v=1');
  assert.equal(x.pin(2), 1);
  const nf = await x.get(ip, '/yok');
  assert.equal(nf.code, 404);
  assert.equal(nf.body, 'Yok: /yok');
  const wrong = await x.get('192.168.4.99', '/');
  assert.equal(wrong.code, 0);
  assert.match(wrong.error, /ulaşılamadı/);
});

test('WebServer: loop() handleClient çağırmazsa istek zaman aşımına düşer', async () => {
  const x = esp([WEB_LED.replace('void loop() { server.handleClient(); }', 'void loop() { delay(10); }')]);
  x.run(2);
  const ip = x.out().trim().split('\n').pop().trim();
  const r = await x.get(ip, '/on');
  assert.equal(r.code, 0);
  assert.match(r.error, /handleClient/);
});

const MQTT = (id, pub, sub) => `
#include <WiFi.h>
#include <PubSubClient.h>
WiFiClient esp;
PubSubClient mqtt(esp);
String son = "";
void geldi(char* konu, byte* yuk, unsigned int uzunluk) {
  son = "";
  for (int i = 0; i < uzunluk; i++) son += (char)yuk[i];
  Serial.println(String(konu) + "=" + son + " (" + String(uzunluk) + ")");
  if (son == "ac") digitalWrite(2, HIGH);
  if (son == "kapa") digitalWrite(2, LOW);
}
void setup() {
  pinMode(2, OUTPUT);
  Serial.begin(115200);
  WiFi.begin("${DEFAULT_AP.ssid}", "${DEFAULT_AP.pass}");
  while (WiFi.status() != WL_CONNECTED) delay(100);
  mqtt.setServer("broker.arcyra.local", 1883);
  mqtt.setCallback(geldi);
  while (!mqtt.connect("${id}")) delay(500);
  mqtt.subscribe("${sub}");
}
unsigned long t = 0;
int n = 0;
void loop() {
  mqtt.loop();
  if (${pub ? 1 : 0} && millis() - t > 500) { t = millis(); n++; mqtt.publish("${pub || 'x'}", String(n)); }
}
`;

test('MQTT: iki ESP32 haberleşir, panel yayını geri çağırmayı ve LED’i tetikler', () => {
  const x = esp([MQTT('a', 'sayac', 'ev/#'), MQTT('b', null, 'sayac')]);
  x.run(3);
  assert.match(x.out(x.boards[1]), /sayac=\d+ \(1\)/);
  panelPublish(x.s, 'ev/led', 'ac');
  x.run(0.2);
  assert.match(x.out(x.boards[0]), /ev\/led=ac \(2\)/);
  assert.equal(x.pin(2, x.boards[0]), 1);
  panelPublish(x.s, 'ev/led', 'kapa');
  x.run(0.2);
  assert.equal(x.pin(2, x.boards[0]), 0);
  assert.ok(x.s.wifi.broker.log.some((m) => m.topic === 'sayac' && m.from === 'a'));
});

test('Wi-Fi yalnızca ESP32’de: Uno’da WiFi kullanımı hata verir', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', { code: 'WebServer server(80);\nvoid setup(){}\nvoid loop(){}' }, { x: 0, z: 0 });
  const s = new Simulation(c);
  steps(s, 0.2);
  assert.match(s.states.get(u.id).error?.message || '', /yalnızca ESP32/);
});

test('yardımcılar: konu eşleşmesi, URL ve sorgu ayrıştırma', () => {
  assert.ok(topicMatch('ev/#', 'ev/salon/isik'));
  assert.ok(topicMatch('ev/+/isik', 'ev/salon/isik'));
  assert.ok(!topicMatch('ev/+', 'ev/salon/isik'));
  assert.ok(topicMatch('a', 'a'));
  assert.deepEqual(parseUrl('http://192.168.4.10:8080/led?x=1'), { ip: '192.168.4.10', port: 8080, path: '/led', query: 'x=1' });
  assert.deepEqual(parseUrl('192.168.4.10'), { ip: '192.168.4.10', port: 80, path: '/', query: '' });
  assert.deepEqual(parseQuery('a=1&b=x%20y&c'), { a: '1', b: 'x y', c: '' });
});
