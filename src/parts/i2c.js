// I2C veri yolu: modülün SDA/SCL uçlarından karta giden yolu bulur. Yol doğrudan olabilir ya da bir TCA9548A
// çoklayıcının seçili kanalından ve BSS138 seviye dönüştürücüden geçebilir (zincirleme de olur).
// Kütüphaneler (src/mcu/libs.js → moduleHelpers) ve ekran parçaları aynı yolu kullanır.

/** TCA9548A uçları */
export const TCA = { VIN: 0, GND: 1, SDA: 2, SCL: 3, RST: 4, A0: 5, A1: 6, A2: 7, sd: (ch) => 8 + 2 * ch, sc: (ch) => 9 + 2 * ch };
/** BSS138 seviye dönüştürücü uçları; CH: [LVx, HVx] çiftleri */
export const LS = { LV: 2, GND: 3, HV: 8, GND2: 9, CH: [[0, 6], [1, 7], [4, 10], [5, 11]] };

/** Terminalin ağı (boşta ise null) */
const netOf = (sim, c, t) => {
  const n = sim.netOfTerm(c, t);
  return n == null || n < -1 ? null : n;
};
const repOf = (sim, c) => sim.result?.comp.get(c.id) || {};

/** Çoklayıcı çalışıyor mu? (beslemesi var, RST LOW'a çekilmemiş) */
export function tcaAwake(sim, c) {
  const V = repOf(sim, c).V ?? 0;
  if (V < 1.65) return false;
  const rst = sim.terminalVoltage(c, TCA.RST);
  return rst == null || rst - (sim.terminalVoltage(c, TCA.GND) ?? 0) > 0.3 * V;
}

/** Seviye dönüştürücünün iki yanı da besleniyor mu? */
export function shiftOn(sim, c) {
  const r = repOf(sim, c);
  return r.lv > 0.5 && r.hv > 0.5;
}

/** Seviye dönüştürücünün `net` ağına bağlı kanalının öbür ucundaki ağlar */
export function shiftPeers(sim, c, net) {
  const out = [];
  for (const [l, h] of LS.CH) {
    const a = netOf(sim, c, l);
    const b = netOf(sim, c, h);
    if (a == null || b == null) continue;
    if (a === net) out.push(b);
    else if (b === net) out.push(a);
  }
  return out;
}

/** SDA ve SCL ağları aynı kartın I2C pinlerine bağlı olan kartlar */
function boardsOn(sim, sda, scl) {
  const cs = sim.boardPinsOnNet(scl);
  return sim.boardPinsOnNet(sda).filter((a) => {
    const pins = a.st?.i2cPins || a.spec.i2c;
    return pins && a.g === pins.sda && cs.some((b) => b.board.id === a.board.id && b.g === pins.scl);
  });
}

/** Modülden kartlara giden yollar: [{ board, via: [{ c, ch? }] }]. Yalnız kablolamaya bağlıdır, ağ listesiyle saklanır. */
function i2cPaths(sim, comp, sdaT, sclT) {
  const net = sim.ensureNet();
  const cache = (net.i2cPaths ||= new Map());
  const key = `${comp.id}:${sdaT}:${sclT}`;
  if (cache.has(key)) return cache.get(key);
  const out = [];
  const seen = new Set();
  const walk = (sda, scl, via) => {
    if (sda == null || scl == null || seen.has(`${sda}:${scl}`)) return;
    seen.add(`${sda}:${scl}`);
    const found = boardsOn(sim, sda, scl);
    for (const b of found) out.push({ board: b.board, via });
    if (found.length) return;
    for (const c of sim.circuit.components) {
      if (c.type === 'tca9548a') {
        for (let ch = 0; ch < 8; ch++)
          if (netOf(sim, c, TCA.sd(ch)) === sda && netOf(sim, c, TCA.sc(ch)) === scl) walk(netOf(sim, c, TCA.SDA), netOf(sim, c, TCA.SCL), [...via, { c, ch }]);
      } else if (c.type === 'levelshift') {
        const [a] = shiftPeers(sim, c, sda);
        const [b] = shiftPeers(sim, c, scl);
        walk(a, b, [...via, { c }]);
      }
    }
  };
  walk(netOf(sim, comp, sdaT), netOf(sim, comp, sclT), []);
  cache.set(key, out);
  return out;
}

/** Yol üstündeki parça şu an geçiriyor mu? Çoklayıcıda kanal seçili, seviye dönüştürücüde iki yan beslenmiş olmalı. */
const passes = (sim, { c, ch }) => (ch == null ? shiftOn(sim, c) : tcaAwake(sim, c) && !!((sim.states.get(c.id)?.mask || 0) & (1 << ch)));

/**
 * Modülün (sdaT / sclT uçları) kablolarla ulaştığı kartlar.
 * @returns {{ board, st, mux: boolean, open: boolean }[]} mux: yolda çoklayıcı var; open: yol şu an açık (kanal seçili)
 */
export function i2cLinks(sim, comp, sdaT, sclT) {
  return i2cPaths(sim, comp, sdaT, sclT).map((p) => ({
    board: p.board,
    st: sim.states.get(p.board.id),
    mux: p.via.some((v) => v.ch != null),
    open: p.via.every((v) => passes(sim, v)),
  }));
}

/** Kartın I2C pinleri kodla değişince (machine.I2C(sda=…)) saklanan yolları siler */
export const i2cForget = (sim) => {
  if (sim?.net) sim.net.i2cPaths = null;
};

/** Ekran parçaları için: modülün bağlı olduğu ilk kart (çoklayıcı kanalı kapalı olsa da kablolama doğruysa) ya da null */
export const i2cLink = (sim, comp, sdaT, sclT) => i2cLinks(sim, comp, sdaT, sclT)[0] || null;
