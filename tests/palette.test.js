// Komut paleti: Türkçe duyarlı bulanık arama
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, fuzzyScore, rankItems } from '../src/ui/palette.js';

test('Türkçe karakterler sadeleşir', () => {
  assert.equal(fold('Işık ŞALTER Göstergesi ÇÜ'), 'isik salter gostergesi cu');
});

test('bulanık eşleşme: alt dize, kelime başı ve harf sırası', () => {
  assert.ok(fuzzyScore('isigi', 'Trafik ışığı'));
  assert.ok(fuzzyScore('ldr', 'LDR (ışık sensörü)').score > fuzzyScore('ldr', 'Lehimsiz devre rafı').score);
  assert.equal(fuzzyScore('xyz', 'Direnç'), null);
  assert.ok(fuzzyScore('gaz alarm', 'Gaz alarmı (MQ-2 + röle + fan)'));
  assert.ok(fuzzyScore('alarm gaz', 'Gaz alarmı (MQ-2 + röle + fan)'), 'kelime sırası önemsiz');
  const h = fuzzyScore('rfid', 'RFID okuyucu').hits;
  assert.deepEqual(h, [0, 1, 2, 3]);
});

test('sıralama: en iyi eşleşme başta; boş sorguda gizli öğeler görünmez', () => {
  const items = [
    { group: 'Komutlar', label: 'Geri al', run() {} },
    { group: 'Parça ekle', label: 'Direnç', hiddenUntilSearch: true, run() {} },
    { group: 'Parça ekle', label: 'Röle modülü (5 V, 1 kanal)', hiddenUntilSearch: true, run() {} },
    { group: 'Projeler', label: 'Gaz alarmı (MQ-2 + röle + fan)', hiddenUntilSearch: true, run() {} },
  ];
  assert.deepEqual(
    rankItems(items, '').map((r) => r.it.label),
    ['Geri al'],
  );
  const r = rankItems(items, 'röle');
  assert.equal(r[0].it.label, 'Röle modülü (5 V, 1 kanal)');
  assert.equal(r.length, 2);
  assert.equal(rankItems(items, 'direnc')[0].it.label, 'Direnç');
});
