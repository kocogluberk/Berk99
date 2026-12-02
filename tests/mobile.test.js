// Mobil platform katmanı (Capacitor): saf yardımcılar, masaüstüyle aynı API isteği, yapılandırma
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const M = await import('../src/platform/mobile.js');

test('Node/tarayıcıda mobil katman devreye girmez', () => {
  assert.equal(M.isNative, false);
  assert.equal(M.mobilePlatform, null);
});

test('güvenli dosya adı', () => {
  assert.equal(M.safeFileName('devre.devre'), 'devre.devre');
  assert.equal(M.safeFileName('../../etc/passwd'), 'passwd');
  assert.equal(M.safeFileName('a:b*c?.txt'), 'a_b_c_.txt');
  assert.equal(M.safeFileName('..'), 'dosya');
  assert.equal(M.safeFileName(''), 'dosya');
});

test('Claude isteği masaüstüyle aynı model ve biçimde', () => {
  const body = M.visionRequestBody({ imageB64: 'AAAA', mediaType: 'image/jpeg', prompt: 'p', schema: { type: 'object' } });
  const desk = readFileSync(new URL('../electron/vision.cjs', import.meta.url), 'utf8');
  assert.ok(desk.includes(`model: '${body.model}'`), 'masaüstü ile aynı model');
  assert.equal(body.fallbacks, 'default');
  assert.equal(body.output_config.format.type, 'json_schema');
  assert.equal(body.messages[0].content[0].type, 'image');
});

test('API yanıtı ve hata kodları Türkçe iletilere çevrilir', () => {
  const ok = M.parseVisionResponse(200, { stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: '{"parts":[]}' }], usage: { input_tokens: 1, output_tokens: 2 } });
  assert.deepEqual(ok.spec, { parts: [] });
  assert.match(M.parseVisionResponse(401, {}).message, /anahtar/);
  assert.match(M.parseVisionResponse(429, {}).message, /sınır/);
  assert.match(M.parseVisionResponse(200, { stop_reason: 'refusal', content: [] }).message, /reddetti/);
  assert.match(M.parseVisionResponse(200, { stop_reason: 'end_turn', content: [{ type: 'text', text: 'bozuk' }] }).message, /anlaşılamadı/);
});

test('Capacitor yapılandırması ve yerel projeler', () => {
  const cfg = JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url)));
  assert.equal(cfg.webDir, 'dist');
  assert.equal(cfg.appId, 'com.devre3b.app');
  assert.ok(existsSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url)));
  assert.ok(existsSync(new URL('../ios/App/App.xcodeproj/project.pbxproj', import.meta.url)));
  // Capacitor paketleri masaüstü exe'sine girmesin
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
  assert.ok(!Object.keys(pkg.dependencies).some((k) => k.startsWith('@capacitor/')));
});

test('telefon sensörleri için yerel izinler tanımlı', () => {
  const man = readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
  for (const p of ['RECORD_AUDIO', 'CAMERA', 'ACCESS_FINE_LOCATION', 'INTERNET']) assert.ok(man.includes(`android.permission.${p}`), p);
  assert.match(man, /android.hardware.camera" android:required="false"/);
  const plist = readFileSync(new URL('../ios/App/App/Info.plist', import.meta.url), 'utf8');
  for (const k of ['NSCameraUsageDescription', 'NSMicrophoneUsageDescription', 'NSLocationWhenInUseUsageDescription', 'NSMotionUsageDescription', 'NSPhotoLibraryUsageDescription']) assert.ok(plist.includes(`<key>${k}</key>`), k);
});
