// v9 haberleşme / IoT modülleri: RFID okuyucu, nRF24L01 kablosuz, DS3231 gerçek zaman saati, SD kart.
// Elektriksel olarak birer yük; asıl davranışları kart kütüphanelerinde (src/mcu/libs.js).
const row = (names, z = 0, x0 = null) => {
  const start = x0 ?? -Math.floor(names.length / 2) * 0.5;
  return names.map((name, i) => ({ x: start + i * 0.5, z, name }));
};
function power(S, vccT, gndT) {
  if (S.floating(vccT) || S.floating(gndT)) return 0;
  return S.v(vccT) - S.v(gndT);
}

/** RFID kart kimlikleri (seçilebilir kartlar) */
export const RFID_CARDS = [
  ['none', 'Kart yok'],
  ['A3 5F 1C 0B', 'Mavi anahtarlık (A3 5F 1C 0B)'],
  ['04 B2 9E 61', 'Beyaz kart (04 B2 9E 61)'],
  ['DE AD BE EF', 'Öğrenci kartı (DE AD BE EF)'],
];

export const PARTS = [
  {
    type: 'rc522',
    name: 'RFID okuyucu (RC522)',
    prefix: 'RFID',
    category: 'Modüller',
    desc: '13,56 MHz RFID kart/anahtarlık okur (UID). SPI ile bağlanır: SDA→10, SCK→13, MOSI→11, MISO→12, RST→9, 3.3V→3,3 V. MFRC522 kütüphanesiyle kullanılır. Kartı yaklaştırmak için listeden seç.',
    terminals: row(['SDA', 'SCK', 'MOSI', 'MISO', 'IRQ', 'GND', 'RST', '3.3V']),
    prunable: true,
    defaults: () => ({ card: 'none' }),
    schema: [{ key: 'card', label: 'Okuyucuya yaklaştırılan kart', kind: 'select', options: RFID_CARDS }],
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[7], e.nodes[5], 0.013 / 3.3);
    },
    report(c, st, S) {
      return { V: power(S, 7, 5), I: 0, P: 0 };
    },
    warn: (c, st, r) => (r.V > 3.8 ? `${c.label}: ${r.V.toFixed(1)} V — RC522 3,3 V ile beslenmeli (5 V zarar verir).` : null),
  },
  {
    type: 'nrf24',
    name: 'Kablosuz modül (nRF24L01)',
    prefix: 'RF',
    category: 'Modüller',
    desc: '2,4 GHz kablosuz haberleşme. İki kartın her birine bir modül bağla; biri yazar (openWritingPipe), diğeri dinler (openReadingPipe + startListening). RF24 kütüphanesiyle kullanılır. VCC 3,3 V!',
    terminals: [...row(['GND', 'CE', 'SCK', 'MISO'], 1, -0.75), ...row(['VCC', 'CSN', 'MOSI', 'IRQ'], -1, -0.75)].sort(
      (a, b) => ['GND', 'VCC', 'CE', 'CSN', 'SCK', 'MOSI', 'MISO', 'IRQ'].indexOf(a.name) - ['GND', 'VCC', 'CE', 'CSN', 'SCK', 'MOSI', 'MISO', 'IRQ'].indexOf(b.name),
    ),
    prunable: true,
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[1], e.nodes[0], 0.012 / 3.3);
    },
    report(c, st, S) {
      return { V: power(S, 1, 0), I: 0, P: 0, tx: st.tx || 0, rx: st.rx || 0 };
    },
    warn: (c, st, r) => (r.V > 3.8 ? `${c.label}: ${r.V.toFixed(1)} V — nRF24L01 3,3 V ister.` : null),
  },
  {
    type: 'ds3231',
    name: 'Gerçek zaman saati (DS3231)',
    prefix: 'RTC',
    category: 'Modüller',
    desc: 'Tarih ve saati pil yedeğiyle tutar (I2C 0x68). RTClib ile: rtc.begin(), rtc.now().hour() … Saat, bilgisayar saatinden ya da rtc.adjust() ile ayarlanır.',
    terminals: row(['32K', 'SQW', 'SCL', 'SDA', 'VCC', 'GND']),
    prunable: true,
    defaults: () => ({ source: 'pc', temp: 24 }),
    schema: [
      {
        key: 'source',
        label: 'Başlangıç saati',
        kind: 'select',
        options: [
          ['pc', 'Bilgisayar saati'],
          ['2026-01-01T08:59:50', '1 Ocak 2026 08:59:50 (alarm denemesi)'],
          ['2026-12-31T23:59:50', 'Yılbaşından 10 s önce'],
        ],
      },
      { key: 'temp', label: 'Ortam sıcaklığı', kind: 'range', unit: '°C', min: -10, max: 60, step: 0.25 },
    ],
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[4], e.nodes[5], 0.0002 / 3.3);
    },
    report(c, st, S) {
      return { V: power(S, 4, 5), I: 0, P: 0 };
    },
  },
  {
    type: 'sdcard',
    name: 'SD kart modülü',
    prefix: 'SD',
    category: 'Modüller',
    desc: 'microSD karta dosya yazar/okur (veri kaydı). SPI: CS→4 (ya da 10), SCK→13, MOSI→11, MISO→12. SD kütüphanesiyle: SD.begin(4), SD.open("log.txt", FILE_WRITE). Kartın içeriği seçilince panelde görünür ve indirilebilir.',
    terminals: row(['GND', 'VCC', 'MISO', 'MOSI', 'SCK', 'CS']),
    prunable: true,
    defaults: () => ({ files: {}, inserted: true }),
    schema: [{ key: 'inserted', label: 'Kart', kind: 'toggle', on: '⏏ Kartı çıkar', off: '💾 Kartı tak' }],
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[1], e.nodes[0], (st.busy ? 0.06 : 0.002) / 5);
    },
    report(c, st, S) {
      return { V: power(S, 1, 0), I: 0, P: 0, busy: !!st.busy, files: Object.keys(c.props.files || {}).length };
    },
  },
];
