// r5c: Arduino C kütüphane bağlamaları (sensör modülleri). classes(rt, M, L) yeni sınıfları, CONSTS sabitleri döndürür
// (kalıp için libs.js içindeki r4cClasses'a bak). Modüller I2C hattı (SDA/SCL) üzerinden ağ bağlantısıyla bulunur.
import { pulseWave } from '../parts/r4c.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;

/** MAX30102: hedef SpO₂ için kırmızı/IR oranı R (Maxim algoritmasının eğrisi: SpO₂ = −45,06 R² + 30,354 R + 94,845, büyük kök) */
export function spo2Ratio(spo2) {
  const s = clamp(Number(spo2) || 98, 70, 99.9);
  const disc = 30.354 * 30.354 - 4 * 45.06 * (s - 94.845);
  return (30.354 + Math.sqrt(Math.max(0, disc))) / (2 * 45.06);
}

/** APDS-9960 renk tablosu: önündeki yüzey → ham RGBC (16 bit, varsayılan kazanç/tümleme ≈) */
const APDS_COLORS = {
  white: [1450, 1620, 1380, 4300],
  red: [1380, 260, 230, 1820],
  green: [260, 1150, 420, 1760],
  blue: [210, 520, 1250, 1900],
  yellow: [1420, 1300, 330, 3000],
  dark: [6, 7, 5, 18],
};
const GESTURE = { up: 1, down: 2, left: 3, right: 4 };

export function classes(rt, M, L) {
  const sim = () => rt.sim;
  const rep = (m) => sim()?.result?.comp.get(m.id) || {};
  const simTime = () => rt.time || 0;
  /** I2C hattındaki modül: tür + (isteğe bağlı) adres eşleşmesi */
  const i2c = (type, sdaT, sclT, addr) => M.i2cFind(type, sdaT, sclT, (c) => addr == null || (sim() ? (rep(c).addr ?? addr) === addr : true));
  const wait = (s) => {
    rt.time += s;
  };
  const sea = (p, s) => 44330 * (1 - Math.pow(p / s, 1 / 5.255));

  return {
    // ---- Adafruit Unified Sensor olay yapısı (AHTX0 getEvent)
    sensors_event_t: () => ({ temperature: 0, relative_humidity: 0, pressure: 0, timestamp: 0, version: 1, sensor_id: 0, type: 0 }),

    // ---- Adafruit_BME280 (begin varsayılanı 0x77!)
    Adafruit_BME280: () => {
      let mod = null;
      let addr = 0x77;
      const get = () => (mod = i2c('bme280', 3, 2, addr) || null);
      const ok = () => get() && rep(mod).i2c !== false;
      return {
        begin: ([a = 0x77] = []) => {
          addr = Number(a);
          wait(0.002);
          return ok() ? 1 : 0;
        },
        sensorID: () => (ok() ? 0x60 : 0xff),
        setSampling: () => undefined,
        takeForcedMeasurement: () => (ok() ? 1 : 0),
        readTemperature: () => (ok() ? r2(Number(mod.props.temp) + 0.01 * Math.sin(simTime() * 3)) : NaN),
        readHumidity: () => (ok() ? r2(clamp(Number(mod.props.hum), 0, 100)) : NaN),
        readPressure: () => (ok() ? Number(mod.props.pressure) * 100 + 1.5 * Math.sin(simTime() * 2) : NaN),
        readAltitude: ([s = 1013.25] = []) => (ok() ? sea(Number(mod.props.pressure), Number(s)) : NaN),
        seaLevelForAltitude: ([alt, p]) => Number(p) / Math.pow(1 - Number(alt) / 44330, 5.255),
      };
    },

    // ---- Adafruit_SHT31
    Adafruit_SHT31: () => {
      let mod = null;
      let addr = 0x44;
      let heat = false;
      const get = () => (mod = i2c('sht31', 3, 2, addr) || null);
      const temp = () => (get() ? r2(Number(mod.props.temp)) : NaN);
      const hum = () => (get() ? r2(clamp(Number(mod.props.hum), 0, 100)) : NaN);
      return {
        begin: ([a = 0x44] = []) => {
          addr = Number(a);
          wait(0.001);
          return get() ? 1 : 0;
        },
        reset: () => undefined,
        readStatus: () => (heat ? 0x2000 : 0),
        heater: ([on]) => {
          heat = !!on;
        },
        isHeaterEnabled: () => (heat ? 1 : 0),
        readTemperature: () => {
          wait(0.0155); // yüksek tekrarlanabilirlik: 15,5 ms
          return temp();
        },
        readHumidity: () => {
          wait(0.0155);
          return hum();
        },
        readBoth: (args, n, refs) => {
          wait(0.0155);
          if (!get()) return 0;
          refs?.[0]?.(temp());
          refs?.[1]?.(hum());
          return 1;
        },
      };
    },

    // ---- Adafruit_AHTX0 (AHT10/AHT20): getEvent(&nem, &sicaklik)
    Adafruit_AHTX0: () => {
      let mod = null;
      const get = () => (mod = i2c('aht20', 3, 2) || null);
      return {
        begin: () => {
          wait(0.04); // açılış kalibrasyon bekleme
          return get() ? 1 : 0;
        },
        getStatus: () => (get() ? 0x18 : 0xff),
        getEvent: ([h, t]) => {
          wait(0.08);
          if (!get()) return 0;
          if (h && typeof h === 'object') Object.assign(h, { relative_humidity: r2(clamp(Number(mod.props.hum), 0, 100)), timestamp: Math.round(rt.time * 1000) });
          if (t && typeof t === 'object') Object.assign(t, { temperature: r2(Number(mod.props.temp)), timestamp: Math.round(rt.time * 1000) });
          return 1;
        },
      };
    },
    // ---- SparkFun Qwiic AHT20 kütüphanesi
    AHT20: () => {
      let mod = null;
      const get = () => (mod = i2c('aht20', 3, 2) || null);
      return {
        begin: () => (get() ? 1 : 0),
        isConnected: () => (get() ? 1 : 0),
        available: () => (get() ? 1 : 0),
        getTemperature: () => {
          wait(0.08);
          return get() ? r2(Number(mod.props.temp)) : NaN;
        },
        getHumidity: () => (get() ? r2(clamp(Number(mod.props.hum), 0, 100)) : NaN),
      };
    },

    // ---- Adafruit_BMP085 (BMP180 ile uyumlu)
    Adafruit_BMP085: () => {
      let mod = null;
      let mode = 3;
      const get = () => (mod = i2c('bmp180', 3, 2) || null);
      const conv = () => wait([0.005, 0.008, 0.014, 0.026][clamp(mode, 0, 3)] + 0.005);
      const pa = () => Math.round(Number(mod.props.pressure) * 100);
      return {
        begin: ([m = 3] = []) => {
          mode = clamp(Number(m) | 0, 0, 3);
          return get() ? 1 : 0;
        },
        readTemperature: () => {
          if (!get()) return NaN;
          wait(0.005);
          return Math.round(Number(mod.props.temp) * 10) / 10; // 0,1 °C çözünürlük
        },
        readPressure: () => {
          if (!get()) return 0;
          conv();
          return pa();
        },
        readSealevelPressure: ([alt = 0] = []) => {
          if (!get()) return 0;
          conv();
          return Math.round(pa() / Math.pow(1 - Number(alt) / 44330, 5.255));
        },
        readAltitude: ([s = 101325] = []) => {
          if (!get()) return NaN;
          conv();
          return sea(pa(), Number(s));
        },
      };
    },

    // ---- SparkFun MAX3010x (MAX30105.h) — MAX30102 için de kullanılır
    MAX30105: () => {
      let mod = null;
      let started = false;
      let ledAmp = 0x1f;
      let lastSample = -1;
      const get = () => (mod = i2c('max30102', 2, 1) || null);
      const sample = () => {
        if (!started || !get()) return [0, 0];
        const t = rt.time;
        if (!mod.props.finger) {
          const amb = 1800 + 400 * Math.sin(t * 7.3);
          return [Math.round(amb), Math.round(amb * 0.6)];
        }
        const bpm = clamp(Number(mod.props.bpm) || 72, 30, 220);
        const ph = ((t * bpm) / 60) % 1;
        const w = pulseWave(ph) / 0.17; // −0,2 … 1
        const k = ledAmp / 0x1f;
        const dcIr = 118000 * k;
        const dcRed = 92000 * k;
        const acIr = 0.012 * dcIr;
        const acRed = spo2Ratio(mod.props.spo2) * 0.012 * dcRed; // (ACr/DCr)/(ACir/DCir) = R
        return [Math.round(Math.min(dcIr + acIr * w, 262143)), Math.round(Math.min(dcRed + acRed * w, 262143))];
      };
      return {
        begin: () => (get() ? 1 : 0),
        setup: ([amp = 0x1f] = []) => {
          ledAmp = clamp(Number(amp) || 0, 0, 255);
          started = true;
        },
        setPulseAmplitudeRed: ([a]) => {
          ledAmp = clamp(Number(a) || 0, 0, 255) || ledAmp;
        },
        setPulseAmplitudeIR: () => undefined,
        setPulseAmplitudeGreen: () => undefined,
        shutDown: () => {
          started = false;
        },
        wakeUp: () => {
          started = true;
        },
        readPartID: () => (get() ? 0x15 : 0),
        getIR: () => {
          wait(0.01);
          return sample()[0];
        },
        getRed: () => {
          wait(0.01);
          return sample()[1];
        },
        check: () => {
          if (!started || !get()) return 0;
          if (rt.time - lastSample < 0.01) wait(0.01 - (rt.time - lastSample));
          lastSample = rt.time;
          return 1;
        },
        safeCheck: () => (started && get() ? 1 : 0),
        available: () => (started && get() ? 1 : 0),
        nextSample: () => undefined,
        getFIFOIR: () => sample()[0],
        getFIFORed: () => sample()[1],
        clearFIFO: () => undefined,
        enableDIETEMPRDY: () => undefined,
        readTemperature: () => {
          if (!get()) return NaN;
          wait(0.03);
          return Math.round((Number(rep(mod).V) > 0 ? 30.5 : 0) * 16) / 16; // yonga sıcaklığı (≈ parmak ısısı)
        },
      };
    },

    // ---- MPU9250 (hideakitai/MPU9250): setup(0x68) → update() → getRoll/Pitch/Yaw
    MPU9250: () => {
      let mod = null;
      let addr = 0x68;
      let decl = 0;
      const get = () => (mod = i2c('mpu9250', 3, 2, addr) || null);
      const rad = (d) => (d * Math.PI) / 180;
      const p = (k) => (mod ? Number(mod.props[k]) || 0 : 0);
      const yaw = () => {
        const y = p('yaw') + decl;
        return ((((y + 180) % 360) + 360) % 360) - 180; // kütüphane −180 … 180 verir
      };
      const H = 260; // mG yatay alan (Türkiye ≈ 0,26 G)
      return {
        setup: ([a = 0x68] = []) => {
          addr = Number(a);
          wait(0.1);
          return get() ? 1 : 0;
        },
        isConnected: () => (get() ? 1 : 0),
        isConnectedMPU9250: () => (get() ? 1 : 0),
        isConnectedAK8963: () => (get() ? 1 : 0),
        isSleeping: () => 0,
        available: () => (mod ? 1 : 0),
        update: () => {
          wait(0.001);
          return get() ? 1 : 0;
        },
        calibrateAccelGyro: () => wait(1),
        calibrateMag: () => wait(5),
        setMagneticDeclination: ([d]) => {
          decl = Number(d) || 0;
        },
        selectFilter: () => undefined,
        setFilterIterations: () => undefined,
        verbose: () => undefined,
        getRoll: () => p('roll'),
        getPitch: () => p('pitch'),
        getYaw: () => (mod ? yaw() : 0),
        getAccX: () => (mod ? -Math.sin(rad(p('pitch'))) : 0),
        getAccY: () => (mod ? Math.sin(rad(p('roll'))) * Math.cos(rad(p('pitch'))) : 0),
        getAccZ: () => (mod ? Math.cos(rad(p('roll'))) * Math.cos(rad(p('pitch'))) : 0),
        getGyroX: () => 0,
        getGyroY: () => 0,
        getGyroZ: () => 0,
        getLinearAccX: () => 0,
        getLinearAccY: () => 0,
        getLinearAccZ: () => 0,
        getMagX: () => (mod ? H * Math.cos(rad(p('yaw'))) : 0),
        getMagY: () => (mod ? -H * Math.sin(rad(p('yaw'))) : 0),
        getMagZ: () => (mod ? 420 : 0),
        getTemperature: () => (mod ? p('temp') : 0),
      };
    },

    // ---- AS5600 (Rob Tillaart): readAngle() 0 … 4095
    AS5600: () => {
      let mod = null;
      let soft = 0; // setDirection (0 saat yönü, 1 tersi)
      let dirPin = 255;
      let lastRaw = null;
      let cum = 0;
      let lastT = null;
      let lastA = 0;
      const get = () => (mod = i2c('as5600', 5, 4) || null);
      const rawOf = () => (mod.props.magnet === 'none' ? 0 : Math.round((((Number(mod.props.angle) % 360) + 360) % 360) / (360 / 4096)) % 4096);
      const hwCcw = () => (dirPin === 255 ? !!rep(mod).ccw : false);
      const angle = () => {
        if (!get()) return 0;
        const raw = rawOf();
        const rev = (soft === 1) !== hwCcw();
        const a = rev ? (4096 - raw) % 4096 : raw;
        if (lastRaw != null) {
          let d = a - lastRaw;
          if (d > 2048) d -= 4096;
          if (d < -2048) d += 4096;
          cum += d;
        } else cum = a;
        lastRaw = a;
        return a;
      };
      return {
        begin: ([p = 255] = []) => {
          dirPin = Number(p);
          return get() ? 1 : 0;
        },
        isConnected: () => (get() ? 1 : 0),
        getAddress: () => 0x36,
        setDirection: ([d = 0] = []) => {
          soft = Number(d) ? 1 : 0;
        },
        getDirection: () => soft,
        readAngle: () => angle(),
        rawAngle: () => (get() ? rawOf() : 0),
        getCumulativePosition: () => {
          angle();
          return cum;
        },
        getRevolutions: () => {
          angle();
          return Math.trunc(cum / 4096);
        },
        resetPosition: () => {
          cum = 0;
          lastRaw = null;
        },
        getAngularSpeed: ([mode = 0] = []) => {
          const a = angle();
          const t = rt.time;
          let w = 0;
          if (lastT != null && t > lastT) {
            let d = a - lastA;
            if (d > 2048) d -= 4096;
            if (d < -2048) d += 4096;
            w = ((d * 360) / 4096) / (t - lastT);
          }
          lastT = t;
          lastA = a;
          return Number(mode) === 1 ? (w * Math.PI) / 180 : w;
        },
        detectMagnet: () => (get() && mod.props.magnet !== 'none' ? 1 : 0),
        magnetTooStrong: () => (get() && mod.props.magnet === 'strong' ? 1 : 0),
        magnetTooWeak: () => (get() && mod.props.magnet === 'weak' ? 1 : 0),
        readMagnitude: () => (!get() ? 0 : { ok: 2200, weak: 600, strong: 3900, none: 0 }[mod.props.magnet] ?? 0),
        readAGC: () => (!get() ? 0 : { ok: 128, weak: 255, strong: 0, none: 255 }[mod.props.magnet] ?? 255),
        readStatus: () => (!get() ? 0 : { ok: 0x20, weak: 0x30, strong: 0x28, none: 0x10 }[mod.props.magnet] ?? 0),
      };
    },

    // ---- Adafruit_APDS9960
    Adafruit_APDS9960: () => {
      let mod = null;
      const en = { prox: false, gest: false, color: false };
      const get = () => (mod = i2c('apds9960', 3, 4) || null);
      const st = () => M.stateOf(mod);
      const rgbc = () => {
        const base = APDS_COLORS[mod.props.color] || APDS_COLORS.white;
        return base;
      };
      return {
        begin: () => (get() ? 1 : 0),
        enable: () => undefined,
        enableProximity: ([on = 1] = []) => {
          en.prox = !!on;
        },
        enableGesture: ([on = 1] = []) => {
          en.gest = !!on;
        },
        enableColor: ([on = 1] = []) => {
          en.color = !!on;
        },
        setProxGain: () => undefined,
        setADCGain: () => undefined,
        setADCIntegrationTime: () => undefined,
        setGestureGain: () => undefined,
        enableProximityInterrupt: () => undefined,
        readProximity: () => (en.prox && get() ? clamp(Math.round(Number(mod.props.proximity) || 0), 0, 255) : 0),
        gestureValid: () => (en.gest && get() && mod.props.gesture !== 'none' && st().gestSeen !== mod.props.gesture ? 1 : 0),
        readGesture: () => {
          if (!en.gest || !get()) return 0;
          const g = mod.props.gesture;
          const s = st();
          if (g === 'none') {
            s.gestSeen = null;
            wait(0.03);
            return 0;
          }
          if (s.gestSeen === g) return 0;
          s.gestSeen = g;
          wait(0.25); // hareket dizisinin sonuna kadar okuma
          return GESTURE[g] ?? 0;
        },
        colorDataReady: () => (en.color && get() ? 1 : 0),
        getColorData: (args, n, refs) => {
          if (!get()) return undefined;
          wait(0.01);
          const v = en.color ? rgbc() : [0, 0, 0, 0];
          v.forEach((x, i) => refs?.[i]?.(x));
          return undefined;
        },
        calculateColorTemperature: ([r, g, b]) => {
          const X = -0.14282 * r + 1.54924 * g + -0.95641 * b;
          const Y = -0.32466 * r + 1.57837 * g + -0.73191 * b;
          const Z = -0.68202 * r + 0.77073 * g + 0.56332 * b;
          const s = X + Y + Z;
          if (!(s > 0)) return 0;
          const xc = X / s;
          const yc = Y / s;
          const nn = (xc - 0.332) / (0.1858 - yc);
          return Math.round(449 * nn ** 3 + 3525 * nn ** 2 + 6823.3 * nn + 5520.33);
        },
        calculateLux: ([r, g, b]) => Math.max(0, Math.round(-0.32466 * r + 1.57837 * g + -0.73191 * b)),
      };
    },

    // ---- Adafruit_CCS811: begin() true → başarılı; WAK LOW olmalı
    Adafruit_CCS811: () => {
      let mod = null;
      let addr = 0x5a;
      let t0 = null;
      let lastRead = -Infinity;
      let data = { eco2: 0, tvoc: 0 };
      let env = null;
      const get = () => (mod = i2c('ccs811', 3, 2, addr) || null);
      const awake = () => get() && rep(mod).wakLow !== false && !rep(mod).reset;
      const ready = () => t0 != null && rt.time - t0 >= 1 && rt.time - lastRead >= 1 - 1e-9;
      return {
        begin: ([a = 0x5a] = []) => {
          addr = Number(a);
          wait(0.02);
          if (!awake()) return 0;
          t0 = rt.time;
          return 1;
        },
        setDriveMode: () => undefined,
        enableInterrupt: () => undefined,
        disableInterrupt: () => undefined,
        setThresholds: () => undefined,
        setEnvironmentalData: ([h, t]) => {
          env = { h: Number(h), t: Number(t) };
        },
        available: () => {
          if (awake() && ready()) return 1;
          wait(0.001); // while (!ccs.available()); döngüsü zamanı ilerletsin
          return 0;
        },
        checkError: () => (awake() ? 0 : 1),
        readData: () => {
          if (!awake()) return 1;
          if (!ready()) return 0;
          lastRead = rt.time;
          // ilk dakikada ısınma: değerler kararlı değil (taban 400 ppm / 0 ppb)
          const warm = clamp((rt.time - t0) / 60, 0, 1);
          const e = clamp(Math.round(Number(mod.props.eco2)), 400, 8192);
          const v = clamp(Math.round(Number(mod.props.tvoc)), 0, 1187);
          data = { eco2: Math.round(400 + (e - 400) * (0.5 + 0.5 * warm)), tvoc: Math.round(v * (0.5 + 0.5 * warm)) };
          void env;
          return 0;
        },
        geteCO2: () => data.eco2,
        getTVOC: () => data.tvoc,
        calculateTemperature: () => 25,
      };
    },

    // ---- NewPing (HC-SR04 ve JSN-SR04T): NewPing sonar(TRIG, ECHO, en_cok_cm)
    NewPing: ([trig, echo, maxCm = 500], n) => {
      rt.checkPin(trig, L(n));
      if (echo !== trig) rt.checkPin(echo, L(n));
      const limit = Math.min(Number(maxCm) || 500, 500);
      const find = () => {
        const m = M.sonar(echo);
        return m && { m, ...(m.type === 'jsnsr04t' ? { min: 25, max: 450 } : { min: 2, max: 400 }) };
      };
      const ping = (maxArg) => {
        const lim = Math.min(Number(maxArg) || limit, limit);
        const f = find();
        let us = 0;
        if (f && M.sonarTrig(f.m, trig)) {
          const d = Number(f.m.props.distance);
          const echoUs = d >= f.min && d <= f.max ? Math.round(d * 58.2) : 0;
          M.sonarPulse(f.m, echoUs);
          if (d <= lim) us = echoUs;
        }
        rt.time += (us || lim * 57 + 200) / 1e6;
        return us;
      };
      const conv = (us, k) => (us ? Math.max(Math.floor((us + k / 2) / k), 1) : 0);
      return {
        ping: ([m] = []) => ping(m),
        ping_cm: ([m] = []) => conv(ping(m), 57),
        ping_in: ([m] = []) => conv(ping(m), 146),
        ping_median: ([it = 5, m] = []) => {
          const v = [];
          for (let i = 0; i < Math.max(1, Number(it) | 0); i++) {
            const u = ping(m);
            if (u) v.push(u);
            rt.time += 0.029;
          }
          if (!v.length) return 0;
          v.sort((a, b) => a - b);
          return v[Math.floor(v.length / 2)];
        },
        convert_cm: ([us]) => conv(Number(us), 57),
        convert_in: ([us]) => conv(Number(us), 146),
      };
    },
  };
}

export const CONSTS = {
  BME280_ADDRESS: 0x77,
  BME280_ADDRESS_ALTERNATE: 0x76,
  SHT31_DEFAULT_ADDR: 0x44,
  BMP085_ULTRALOWPOWER: 0,
  BMP085_STANDARD: 1,
  BMP085_HIGHRES: 2,
  BMP085_ULTRAHIGHRES: 3,
  I2C_SPEED_STANDARD: 100000,
  I2C_SPEED_FAST: 400000,
  AS5600_CLOCK_WISE: 0,
  AS5600_COUNTERCLOCK_WISE: 1,
  AS5600_DEFAULT_ADDRESS: 0x36,
  AS5600_RAW_TO_DEGREES: 360 / 4096,
  AS5600_DEGREES_TO_RAW: 4096 / 360,
  APDS9960_UP: 1,
  APDS9960_DOWN: 2,
  APDS9960_LEFT: 3,
  APDS9960_RIGHT: 4,
  CCS811_ADDRESS: 0x5a,
  CCS811_DRIVE_MODE_IDLE: 0,
  CCS811_DRIVE_MODE_1SEC: 1,
  CCS811_DRIVE_MODE_10SEC: 2,
  CCS811_DRIVE_MODE_60SEC: 3,
  CCS811_DRIVE_MODE_250MS: 4,
  US_ROUNDTRIP_CM: 57,
  US_ROUNDTRIP_IN: 146,
  MAX_SENSOR_DISTANCE: 500,
};

/** I2C taramasında görünen r5c modülleri: { type, sda, scl, minV, addr(c, rapor, sim) } */
export const I2C_DEVICES = [
  { type: 'bme280', sda: 3, scl: 2, minV: 1.7, addr: (c, r) => (r.i2c === false ? null : (r.addr ?? 0x76)) },
  { type: 'sht31', sda: 3, scl: 2, minV: 2.4, addr: (c, r) => r.addr ?? 0x44 },
  { type: 'aht20', sda: 3, scl: 2, minV: 2.2, addr: () => 0x38 },
  { type: 'bmp180', sda: 3, scl: 2, minV: 1.8, addr: () => 0x77 },
  { type: 'max30102', sda: 2, scl: 1, minV: 1.8, addr: () => 0x57 },
  { type: 'mpu9250', sda: 3, scl: 2, minV: 2.4, addr: (c, r) => r.addr ?? 0x68 },
  { type: 'as5600', sda: 5, scl: 4, minV: 3, addr: () => 0x36 },
  { type: 'apds9960', sda: 3, scl: 4, minV: 2.4, addr: () => 0x39 },
  { type: 'ccs811', sda: 3, scl: 2, minV: 1.8, addr: (c, r) => (r.wakLow ? (r.addr ?? 0x5a) : null) },
];
