// Parça kaydı: tüm parça tanımları tek yerden erişilir.
import { PARTS as BASIC } from './basic.js';
import { PARTS as SEMI } from './semi.js';
import { PARTS as BB } from './breadboard.js';
import { PARTS as PROTO } from './protoboard.js';
import { PARTS as BOARDS } from './boards.js';
import { PARTS as INSTR } from './instruments.js';
import { PARTS as ICS } from './ics.js';
import { PARTS as MODULES } from './modules.js';
import { PARTS as MODULES2 } from './modules2.js';
import { PARTS as V5 } from './v5.js';
import { PARTS as V9 } from './v9.js';
import { PARTS as IOT } from './iot.js';
import { PARTS as SENS2 } from './sensors2.js';
import { PARTS as R3 } from './r3.js';
import { PARTS as ROBOTP } from './robot.js';
import { PARTS as DRONEP } from './drone.js';
import { PARTS as R4A } from './r4a.js';
import { PARTS as R4B } from './r4b.js';
import { PARTS as R4C } from './r4c.js';
import { PARTS as R5A } from './r5a.js';
import { PARTS as R5B } from './r5b.js';
import { PARTS as R5C } from './r5c.js';
import { PARTS as R5D } from './r5d.js';
import { PARTS as R5E } from './r5e.js';
import { PARTS as R5F } from './r5f.js';
import { PARTS as SMPS } from './smps.js';

export const CATEGORIES = ['Kaynaklar', 'Pasif', 'Yarı iletken', 'Entegre', 'Giriş', 'Çıkış', 'Modüller', 'Ölçü', 'Montaj', 'Kartlar'];

const REGISTRY = new Map();
for (const def of [...BASIC, ...SEMI, ...ICS, ...MODULES, ...MODULES2, ...V5, ...V9, ...IOT, ...SENS2, ...R3, ...R4A, ...R4B, ...R4C, ...R5A, ...R5B, ...R5C, ...R5D, ...R5E, ...R5F, ...SMPS, ...ROBOTP, ...DRONEP, ...INSTR, ...BB, ...PROTO, ...BOARDS]) {
  if (REGISTRY.has(def.type)) throw new Error(`Yinelenen parça türü: ${def.type}`);
  if (!def.category) def.category = 'Diğer';
  REGISTRY.set(def.type, def);
}

export function getPart(type) {
  const def = REGISTRY.get(type);
  if (!def) throw new Error(`Bilinmeyen parça türü: ${type}`);
  return def;
}

export function hasPart(type) {
  return REGISTRY.has(type);
}

export function allParts() {
  return [...REGISTRY.values()];
}

/** Parçanın yerel terminal listesi. */
export function localTerminals(comp) {
  const def = getPart(comp.type);
  return typeof def.terminals === 'function' ? def.terminals(comp) : def.terminals;
}
