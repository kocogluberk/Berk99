import { PRICES as R4A } from './parts/r4a.js';
import { PRICES as R4B } from './parts/r4b.js';
import { PRICES as R4C } from './parts/r4c.js';
import { PRICES as R5A } from './parts/r5a.js';
import { PRICES as R5B } from './parts/r5b.js';
import { PRICES as SMPS } from './parts/smps.js';
import { PRICES as R5C } from './parts/r5c.js';
import { PRICES as R5D } from './parts/r5d.js';
import { PRICES as R5E } from './parts/r5e.js';
import { PRICES as R5F } from './parts/r5f.js';

// Tahmini birim fiyatlar (TL). Piyasaya göre değişir; kullanıcı tabloda düzenleyebilir.
export const PRICES = {
  battery: 40, dcsupply: 0, ground: 0, note: 0, resistor: 1, potentiometer: 15, ldr: 5, ntc: 8, capacitor: 2, electrolytic: 4,
  inductor: 10, fuse: 5, switch: 12, button: 3, relay: 45, lamp: 15, motor: 35, buzzer: 12, ammeter: 0, voltmeter: 0, solar: 150,
  diode: 2, schottky: 3, zener: 3, led: 2, rgbled: 8, sevenseg: 12, npn: 2, pnp: 2, nmos: 25, ne555: 10, lm358: 12,
  hc00: 15, hc08: 15, hc32: 15, hc86: 15, hc04: 15, hc595: 15, lm7805: 12, ams1117: 10, pc817: 6, logicprobe: 0,
  servo: 70, lcd: 160, hcsr04: 55, dht11: 60, pir: 60, neopixel: 120, joystick: 45, stepper: 120, soil: 30, oled: 150,
  keypad: 45, encoder: 40, irrecv: 60, tm1637: 60, max7219: 90, mpu6050: 90, hc05: 220, funcgen: 0, acsource: 0,
  transformer: 180, bridge: 10, multimeter: 0, scope: 0, logic8: 0, breadboard: 60, uno: 650, nano: 350, esp32: 300,
  rpi4: 3200, pico: 250, spdt: 8, dipswitch: 10, reed: 15, tilt: 8, speaker: 35, bargraph: 30, irled: 3, phototr: 6, lm35: 45, pmos: 30, tip120: 20, lm317: 15, supercap: 60, cd4017: 15, hc74: 15, l293d: 45,
  mq2: 45, soundsensor: 25, rain: 25, flame: 20, acs712: 60, bmp280: 55, bh1750: 50, hall: 20, irobstacle: 20, touch: 15, l298n: 90, relaymod: 35, lm2596: 45, tp4056: 20, vibmotor: 15, fan: 60, solenoid: 120, mosfetmod: 40, trafficmod: 25, rgbstrip: 80, sevseg4: 25, slidepot: 30, rc522: 75, nrf24: 55, ds3231: 70, sdcard: 35, sw420: 20, qmc5883: 65, neo6m: 180,
  hc02: 15, hc14: 15, hc10: 15, hc11: 15, hc27: 15, cd4001: 12, cd4011: 12, cd4069: 12, cd4070: 12, cd4071: 12, cd4081: 12, cd4093: 15,
  lm741: 12, tl072: 18, lm324: 12, lm393: 10, lm339: 12, mcp6002: 25, lm386: 15, lm7809: 12, lm7812: 12, l78l05: 6, lp2950: 15, lm2940: 30, tl431: 4,
  scr: 10, triac: 15, tvs: 6, mov: 5, photodiode: 25, polyfuse: 4, crystal: 6, tantalum: 8, resnet: 6, ferrite: 2,
  toggle: 20, rocker: 15, microswitch: 12, bigbutton: 8, barreljack: 120, usbc: 25, lipo: 140, term2: 5, term3: 7,
  piezo: 8, pump: 70, ttmotor: 45, laser: 25, peltier: 140, electromagnet: 180,
  tcrt5000: 20, waterlevel: 15, mq135: 60, mq7: 60, ldrmod: 15, max4466: 70, uvsensor: 120, adxl335: 150, flex: 450, fsr: 280,
  wheelenc: 35, linearray5: 110, sharpir: 260, tcs34725: 180,
  lipo4s: 1150, esc: 450, bldc: 760, hx711: 220,
  ...R4A,
  ...R4B,
  ...R4C,
  ...R5A,
  ...R5B,
  ...SMPS,
  ...R5C,
  ...R5D,
  ...R5E,
  ...R5F,
};
