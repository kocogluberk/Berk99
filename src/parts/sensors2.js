// Telefon sensörleriyle de beslenebilen modüller: SW-420 titreşim, QMC5883L pusula, NEO-6M GPS.
import { nmeaSentences } from '../sensors/map.js';

const row = (names, z = 0, x0 = null) => {
  const start = x0 ?? -Math.floor(names.length / 2) * 0.5;
  return names.map((name, i) => ({ x: start + i * 0.5, z, name }));
};
function power(S, vccT, gndT) {
  if (S.floating(vccT) || S.floating(gndT)) return 0;
  return S.v(vccT) - S.v(gndT);
}

export const PARTS = [
  {
    type: 'sw420',
    name: 'Titreşim sensörü (SW-420)',
    prefix: 'VIB',
    category: 'Modüller',
    desc: 'İçinde yaylı bir kontak vardır: sarsılınca kısa süre açılır, karşılaştırıcı DO’yu HIGH yapar ve kart üstündeki LED yanar. Hırsız alarmı, darbe/deprem algılama. Telefonu sallayarak da tetikleyebilirsin (📱 sensörler).',
    terminals: row(['VCC', 'GND', 'DO']),
    defaults: () => ({ vibrating: false }),
    toggleKey: 'vibrating',
    schema: [{ key: 'vibrating', label: 'Titreşim', kind: 'toggle', on: '〰 Sallamayı bırak', off: '〰 Salla' }],
    stamp(ctx, c, st, e) {
      const [vcc, gnd, out] = e.nodes;
      ctx.g(vcc, gnd, 0.004 / 5);
      ctx.g(out, c.props.vibrating ? vcc : gnd, 1 / 100);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0, detect: !!c.props.vibrating };
    },
  },
  {
    type: 'qmc5883',
    name: 'Pusula modülü (QMC5883L)',
    prefix: 'CMP',
    category: 'Modüller',
    desc: '3 eksenli manyetometre: Dünya’nın manyetik alanından yönü bulur (I2C 0x0D). QMC5883LCompass kütüphanesiyle compass.getAzimuth() 0–359° verir (0 = kuzey). Telefonun pusulasına bağlanabilir.',
    terminals: row(['VCC', 'GND', 'SCL', 'SDA', 'DRDY']),
    prunable: true,
    defaults: () => ({ heading: 0 }),
    schema: [{ key: 'heading', label: 'Yön (kuzeyden)', kind: 'range', unit: '°', min: 0, max: 359, step: 1 }],
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[0], e.nodes[1], 0.0026 / 3.3);
    },
    report(c, st, S) {
      return { V: power(S, 0, 1), I: 0, P: 0 };
    },
  },
  {
    type: 'neo6m',
    name: 'GPS modülü (NEO-6M)',
    prefix: 'GPS',
    category: 'Modüller',
    desc: 'Uydulardan konum, hız ve saat alır; saniyede bir NMEA cümlesini (ör. $GPRMC) TX ucundan 9600 baud gönderir. TX → kartın RX’ine (SoftwareSerial). TinyGPSPlus ile gps.location.lat() okunur. Telefonun konumuna bağlanabilir.',
    terminals: row(['VCC', 'RX', 'TX', 'GND']),
    dynamic: true,
    prunable: true,
    defaults: () => ({ lat: 39.9208, lon: 32.8541, speed: 0, fix: true }),
    schema: [
      { key: 'lat', label: 'Enlem', kind: 'number', unit: '°', min: -90, max: 90, step: 0.0001 },
      { key: 'lon', label: 'Boylam', kind: 'number', unit: '°', min: -180, max: 180, step: 0.0001 },
      { key: 'speed', label: 'Hız', kind: 'range', unit: 'km/sa', min: 0, max: 120, step: 1 },
      { key: 'fix', label: 'Uydu', kind: 'toggle', on: '🛰 Uydu bağlantısını kes', off: '🛰 Uyduları bul' },
    ],
    initState: () => ({ next: 0.5, pw: 0 }),
    tick(c, st, sim, t) {
      if (st.pw < 2.7 || t < st.next) return;
      st.next = t + 1;
      const base = sim.gpsEpoch ?? (sim.gpsEpoch = Date.now() - t * 1000);
      const text = nmeaSentences({ lat: Number(c.props.lat), lon: Number(c.props.lon), speedKmh: Number(c.props.speed) || 0, date: new Date(base + t * 1000), fix: c.props.fix !== false });
      for (const d of sim.boardPinsOnNet(sim.netOfTerm(c, 2))) {
        if (!d.st) continue;
        if (d.spec.family === 'arduino' && d.g === 0) d.st.rx = (d.st.rx || '') + text;
        if (!d.st.uartRx) d.st.uartRx = new Map();
        d.st.uartRx.set(d.g, ((d.st.uartRx.get(d.g) || '') + text).slice(-4000));
      }
      st.sent = (st.sent || 0) + 1;
    },
    stamp(ctx, c, st, e) {
      ctx.g(e.nodes[0], e.nodes[3], 0.045 / 5);
    },
    report(c, st, S) {
      const pw = power(S, 0, 3);
      st.pw = pw;
      return { V: pw, I: pw > 0 ? 0.045 : 0, P: 0, fix: c.props.fix !== false && pw >= 2.7 };
    },
  },
];
