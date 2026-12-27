// Telefon (ya da bilgisayar) sensörlerini devredeki parçalara bağlar.
// Kaynaklar tembel açılır, kullanan parça kalmayınca kapanır. Kamera görüntüsü ve ses kaydedilmez:
// yalnız ortalama parlaklık ve ses düzeyi okunur; konum cihazdan çıkmaz.
import { tiltFromOrientation, joystickFromTilt, isTilted, shakeDetector, dbFromRms, luxFromLuma, headingFromEvent } from '../sensors/map.js';

/** Parça türü → hangi sensör, nasıl uygulanır */
export const SENSOR_BINDINGS = {
  mpu6050: { source: 'motion', label: 'eğim (ivmeölçer)', apply: (c, v) => setProps(c, { tiltX: v.tiltX, tiltY: v.tiltY }) },
  tilt: { source: 'motion', label: 'eğim', apply: (c, v) => setProps(c, { tilted: isTilted(v) }) },
  joystick: { source: 'motion', label: 'eğim (telefonu yatırarak)', apply: (c, v) => setProps(c, joystickFromTilt(v)) },
  sw420: { source: 'shake', label: 'sallama (ivmeölçer)', apply: (c, v) => setProps(c, { vibrating: !!v }) },
  soundsensor: { source: 'mic', label: 'mikrofon', apply: (c, v) => setProps(c, { db: v }) },
  ldr: { source: 'light', label: 'kamera (ortam ışığı)', apply: (c, v) => setProps(c, { lux: v }) },
  phototr: { source: 'light', label: 'kamera (ortam ışığı)', apply: (c, v) => setProps(c, { lux: v }) },
  bh1750: { source: 'light', label: 'kamera (ortam ışığı)', apply: (c, v) => setProps(c, { lux: v }) },
  touch: { source: 'touch', label: 'ekrana dokunma', apply: (c, v) => setProps(c, { touched: !!v }) },
  qmc5883: { source: 'compass', label: 'pusula', apply: (c, v) => setProps(c, { heading: v }) },
  neo6m: { source: 'location', label: 'konum (GPS)', apply: (c, v) => setProps(c, { lat: v.lat, lon: v.lon, speed: v.speed, fix: true }) },
};

export const SOURCE_INFO = {
  motion: { icon: 'ruler', name: 'Eğim', unit: '°' },
  shake: { icon: 'pulse', name: 'Sallama' },
  compass: { icon: 'compass', name: 'Pusula', unit: '°' },
  mic: { icon: 'sound', name: 'Mikrofon', unit: 'dB' },
  light: { icon: 'sun', name: 'Işık (kamera)', unit: 'lx' },
  location: { icon: 'pin', name: 'Konum (GPS)' },
  touch: { icon: 'hand', name: 'Dokunma' },
};

/** Değişen özellikleri yazar; değişiklik olduysa true */
function setProps(c, vals) {
  let ch = false;
  for (const [k, v] of Object.entries(vals)) {
    if (c.props[k] !== v) {
      c.props[k] = v;
      ch = true;
    }
  }
  return ch;
}

/** Bu ortamda bir kaynağın kullanılabilirliği (izin istenmeden önceki tahmin) */
export function sourceAvailable(src, env = globalThis) {
  const nav = env.navigator || {};
  const coarse = typeof env.matchMedia === 'function' && env.matchMedia('(pointer: coarse)').matches;
  switch (src) {
    case 'motion':
    case 'shake':
    case 'compass':
      return 'DeviceOrientationEvent' in env && coarse;
    case 'mic':
    case 'light':
      return !!nav.mediaDevices?.getUserMedia;
    case 'location':
      return 'geolocation' in nav;
    case 'touch':
      return true;
    default:
      return false;
  }
}

export class PhoneSensors {
  /**
   * @param opts { getCircuit(), onChange(changedComps[]), onStatus(src, state, msg), touchHost: Element }
   */
  constructor(opts) {
    this.opts = opts;
    this.bound = new Map(); // compId → type
    this.values = {}; // kaynak → son değer
    this.state = {}; // kaynak → 'off' | 'starting' | 'on' | 'denied' | 'error'
    this.stops = {};
    this.shake = shakeDetector();
    this.timer = null;
  }

  isBound(id) {
    return this.bound.has(id);
  }

  sourceOf(type) {
    return SENSOR_BINDINGS[type]?.source || null;
  }

  /** Kullanıcı dokunuşu içinde çağrılmalı (iOS izin istekleri için) */
  async bind(comp) {
    const b = SENSOR_BINDINGS[comp.type];
    if (!b) return false;
    this.bound.set(comp.id, comp.type);
    await this._ensure(b.source);
    this._loop();
    return true;
  }

  unbind(id) {
    this.bound.delete(id);
    this._gc();
  }

  /** Devreden silinen parçaların bağlarını temizle */
  prune(circuit) {
    for (const id of [...this.bound.keys()]) if (!circuit.getComponent(id)) this.bound.delete(id);
    this._gc();
  }

  stopAll() {
    this.bound.clear();
    this._gc();
  }

  /** Uygulama arka plana geçti: kamera/mikrofon/hareket akışlarını bırak, bağları koru */
  pause() {
    if (this.paused) return;
    this.paused = true;
    this._gc();
  }

  /** Ön plana dönüldü: bağlı sensörlerin kaynaklarını yeniden başlat */
  async resume() {
    if (!this.paused) return;
    this.paused = false;
    for (const src of this._needed()) await this._ensure(src).catch(() => {});
    if (this.bound.size) this._loop();
  }

  _needed() {
    if (this.paused) return new Set();
    return new Set([...this.bound.values()].map((t) => SENSOR_BINDINGS[t].source));
  }

  _gc() {
    const need = this._needed();
    for (const src of Object.keys(this.stops)) {
      if (!need.has(src)) {
        try {
          this.stops[src]();
        } catch {
          /* yoksay */
        }
        delete this.stops[src];
        this._status(src, 'off');
      }
    }
    if ((!this.bound.size || this.paused) && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  _status(src, state, msg) {
    this.state[src] = state;
    this.opts.onStatus?.(src, state, msg);
  }

  _loop() {
    if (this.timer) return;
    this.timer = setInterval(() => this._apply(), 100);
  }

  _apply() {
    const circuit = this.opts.getCircuit();
    if (!circuit) return;
    const t = performance.now() / 1000;
    if (this.stops.shake) this.values.shake = this.shake(this._lastAccel, t);
    const changed = [];
    for (const [id, type] of this.bound) {
      const c = circuit.getComponent(id);
      if (!c) continue;
      const b = SENSOR_BINDINGS[type];
      const v = this.values[b.source];
      if (v == null) continue;
      if (b.apply(c, v)) changed.push(c);
    }
    if (changed.length) this.opts.onChange?.(changed);
  }

  async _ensure(src) {
    if (this.stops[src]) return;
    this._status(src, 'starting');
    try {
      this.stops[src] = await this['_start_' + src]();
      this._status(src, 'on');
    } catch (e) {
      const denied = /denied|NotAllowed|permission/i.test(String(e?.name || '') + String(e?.message || ''));
      this._status(src, denied ? 'denied' : 'error', denied ? 'İzin verilmedi. Telefonun ayarlarından bu uygulamaya izin verebilirsin.' : String(e?.message || e));
    }
  }

  async _orientationPermission() {
    // iOS (13+) izin vermeden hiç olay göndermez: red kesin. Diğer platformlarda (yeni Chromium da bu
    // fonksiyonu sunar) sonuç bilgi amaçlıdır; olaylar gelirse kullanılır.
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const ask = async (E) => (E && typeof E.requestPermission === 'function' ? E.requestPermission().catch(() => 'error') : 'granted');
    const r = await ask(globalThis.DeviceOrientationEvent);
    await ask(globalThis.DeviceMotionEvent);
    if (ios && r !== 'granted') throw new Error('permission denied');
  }

  async _start_motion() {
    await this._orientationPermission();
    const h = (e) => {
      if (e.beta == null && e.gamma == null) return;
      this.values.motion = tiltFromOrientation(e.beta, e.gamma, screen.orientation?.angle ?? globalThis.orientation ?? 0);
    };
    addEventListener('deviceorientation', h);
    return () => removeEventListener('deviceorientation', h);
  }

  async _start_shake() {
    await this._orientationPermission();
    const h = (e) => {
      this._lastAccel = e.accelerationIncludingGravity;
    };
    addEventListener('devicemotion', h);
    return () => removeEventListener('devicemotion', h);
  }

  async _start_compass() {
    await this._orientationPermission();
    const evt = 'ondeviceorientationabsolute' in globalThis ? 'deviceorientationabsolute' : 'deviceorientation';
    const h = (e) => {
      const v = headingFromEvent(e);
      if (v != null) this.values.compass = v;
    };
    addEventListener(evt, h);
    return () => removeEventListener(evt, h);
  }

  async _start_mic() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    const iv = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let s = 0;
      for (const x of buf) s += x * x;
      this.values.mic = dbFromRms(Math.sqrt(s / buf.length));
    }, 100);
    return () => {
      clearInterval(iv);
      stream.getTracks().forEach((t) => t.stop());
      ctx.close();
    };
  }

  async _start_light() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 160 }, height: { ideal: 120 } }, audio: false });
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.srcObject = stream;
    await video.play().catch(() => {});
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 24;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const iv = setInterval(() => {
      if (video.readyState < 2) return;
      g.drawImage(video, 0, 0, 32, 24);
      const d = g.getImageData(0, 0, 32, 24).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      this.values.light = luxFromLuma(s / (d.length / 4));
    }, 300);
    return () => {
      clearInterval(iv);
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };
  }

  async _start_location() {
    const geo = navigator.geolocation;
    const first = await new Promise((res, rej) => geo.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }));
    const take = (p) => {
      this.values.location = { lat: Math.round(p.coords.latitude * 1e6) / 1e6, lon: Math.round(p.coords.longitude * 1e6) / 1e6, speed: Math.round((p.coords.speed || 0) * 3.6) };
    };
    take(first);
    const id = geo.watchPosition(take, () => {}, { enableHighAccuracy: true, maximumAge: 2000 });
    return () => geo.clearWatch(id);
  }

  async _start_touch() {
    const host = this.opts.touchHost;
    const pad = document.createElement('button');
    pad.type = 'button';
    pad.className = 'touch-pad';
    pad.innerHTML = '<span>👆</span><b>Dokun</b>';
    pad.title = 'Basılı tuttuğun sürece dokunmatik sensör tetiklenir';
    this.values.touch = false;
    const down = (e) => {
      e.preventDefault();
      pad.classList.add('on');
      this.values.touch = true;
    };
    const up = () => {
      pad.classList.remove('on');
      this.values.touch = false;
    };
    pad.addEventListener('pointerdown', down);
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    pad.addEventListener('pointerleave', up);
    host.appendChild(pad);
    return () => pad.remove();
  }
}

/** Kaynak değerinin kısa metni (panel için) */
export function formatSourceValue(src, v) {
  if (v == null) return '—';
  switch (src) {
    case 'motion':
      return `X ${v.tiltX}°, Y ${v.tiltY}°`;
    case 'shake':
      return v ? 'sallanıyor' : 'sakin';
    case 'compass':
      return `${v}°`;
    case 'mic':
      return `${v} dB`;
    case 'light':
      return `${v} lx`;
    case 'location':
      return `${v.lat.toFixed(5)}, ${v.lon.toFixed(5)}`;
    case 'touch':
      return v ? 'dokunuluyor' : '—';
    default:
      return String(v);
  }
}
