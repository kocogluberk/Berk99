// Telefon sensörü ölçümlerini devre parçalarının değerlerine çeviren saf fonksiyonlar (test edilir).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * DeviceOrientation (beta: öne/arkaya, gamma: sağa/sola, derece) → kartın eğimi.
 * Ekran döndürülmüşse (yatay kullanım) eksenler ekranla birlikte döner.
 */
export function tiltFromOrientation(beta, gamma, screenAngle = 0) {
  const b = Number(beta) || 0;
  const g = Number(gamma) || 0;
  const a = (((Number(screenAngle) || 0) % 360) + 360) % 360;
  let x = g; // sağa yatırma → +X
  let y = b; // öne yatırma → +Y
  if (a === 90) [x, y] = [b, -g];
  else if (a === 180) [x, y] = [-g, -b];
  else if (a === 270) [x, y] = [-b, g];
  return { tiltX: Math.round(clamp(x, -90, 90) * 10) / 10, tiltY: Math.round(clamp(y, -90, 90) * 10) / 10 };
}

/** Eğim → joystick (0–100, ortada 50); ±35° tam sapma */
export function joystickFromTilt({ tiltX, tiltY }) {
  const f = (d) => Math.round(clamp(50 + (d / 35) * 50, 0, 100));
  return { x: f(tiltX), y: f(tiltY) };
}

/** Eğim anahtarı: 45°'den fazla yatırılınca kapanır */
export function isTilted({ tiltX, tiltY }, limit = 45) {
  return Math.hypot(tiltX, tiltY) > limit;
}

/**
 * Sallama algılayıcı: yerçekimi dahil ivmeden (m/s²) |a| − g sapması eşiği aşınca kısa süre "titreşim".
 * Durum nesnesi saklanır: step({x,y,z}, t) → true/false
 */
export function shakeDetector({ threshold = 4, hold = 0.6 } = {}) {
  let until = -Infinity;
  return (acc, t) => {
    if (acc) {
      const m = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      if (Math.abs(m - 9.81) > threshold) until = t + hold;
    }
    return t < until;
  };
}

/** Mikrofon RMS (0–1, tam ölçek) → yaklaşık ses düzeyi (dB SPL, 30–110) */
export function dbFromRms(rms) {
  const r = Math.max(1e-5, Number(rms) || 0);
  const dbfs = 20 * Math.log10(r); // 0 dBFS = tam ölçek
  return Math.round(clamp(dbfs + 100, 30, 110));
}

/** Kamera görüntüsünün ortalama parlaklığı (0–255) → yaklaşık aydınlık (lüks, logaritmik, 1–2000) */
export function luxFromLuma(avg) {
  const l = clamp(Number(avg) || 0, 0, 255) / 255;
  return Math.round(10 ** (l * Math.log10(2000)));
}

/** Pusula yönü (0–360, kuzey = 0, saat yönünde) */
export function headingFromEvent(e) {
  if (!e) return null;
  if (typeof e.webkitCompassHeading === 'number') return Math.round(e.webkitCompassHeading) % 360; // iOS
  if (e.absolute && typeof e.alpha === 'number') return Math.round((360 - e.alpha) % 360); // Android (deviceorientationabsolute)
  return null;
}

// ---------------------------------------------------------------- NMEA (GPS çıktısı)

/** NMEA sağlama toplamı: $ ile * arasındaki karakterlerin XOR'u (2 hane onaltılık) */
export function nmeaChecksum(body) {
  let x = 0;
  for (const ch of body) x ^= ch.charCodeAt(0);
  return x.toString(16).toUpperCase().padStart(2, '0');
}

const pad = (n, w) => String(Math.floor(n)).padStart(w, '0');
function nmeaCoord(deg, isLat) {
  const a = Math.abs(deg);
  const d = Math.floor(a);
  const m = (a - d) * 60;
  const ms = m.toFixed(4).padStart(7, '0');
  return [`${pad(d, isLat ? 2 : 3)}${ms}`, isLat ? (deg >= 0 ? 'N' : 'S') : deg >= 0 ? 'E' : 'W'];
}
const line = (body) => `$${body}*${nmeaChecksum(body)}\r\n`;

/**
 * GPRMC + GPGGA cümleleri.
 * @param p { lat, lon, speedKmh, date: Date (UTC), sats, alt, fix }
 */
export function nmeaSentences({ lat, lon, speedKmh = 0, date = new Date(), sats = 8, alt = 900, fix = true }) {
  const hh = pad(date.getUTCHours(), 2);
  const mm = pad(date.getUTCMinutes(), 2);
  const ss = pad(date.getUTCSeconds(), 2);
  const time = `${hh}${mm}${ss}.00`;
  const dmy = `${pad(date.getUTCDate(), 2)}${pad(date.getUTCMonth() + 1, 2)}${pad(date.getUTCFullYear() % 100, 2)}`;
  if (!fix) return line(`GPRMC,${time},V,,,,,,,${dmy},,,N`) + line(`GPGGA,${time},,,,,0,00,99.99,,,,,,`);
  const [la, ns] = nmeaCoord(lat, true);
  const [lo, ew] = nmeaCoord(lon, false);
  const knots = (speedKmh / 1.852).toFixed(2);
  return line(`GPRMC,${time},A,${la},${ns},${lo},${ew},${knots},0.00,${dmy},,,A`) + line(`GPGGA,${time},${la},${ns},${lo},${ew},1,${pad(sats, 2)},0.9,${alt.toFixed(1)},M,36.0,M,,`);
}

/** NMEA koordinatını ondalık dereceye çevirir (TinyGPS benzeri ayrıştırma) */
export function parseNmeaCoord(v, hemi) {
  if (!v) return NaN;
  const dot = v.indexOf('.');
  const degLen = dot - 2;
  const d = Number(v.slice(0, degLen));
  const m = Number(v.slice(degLen));
  const x = d + m / 60;
  return hemi === 'S' || hemi === 'W' ? -x : x;
}
