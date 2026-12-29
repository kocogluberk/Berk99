// Devredeki robotun donanım profili: hangi motor sürücü girişi, sensör ve düğme kartın hangi pininde?
// Blok kodlama bu bilgiyle hem doğru pinleri yazar hem de devrede olmayan parçaların bloklarını soluk gösterir.
import { compile } from '../sim/solver.js';
import { autoMap } from '../robot/bind.js';

const BOARDS = ['uno', 'nano', 'esp32'];

/** Profil: { ok, board, why, left, right, lines[], array[], sonars[], encoders[], ldrs[], bumpers[], buttons[], leds[], buzzer, servo, color, ir } */
export function robotProfile(circuit) {
  const none = (why) => ({ ok: false, why, board: null, lines: [], array: null, sonars: [], encoders: [], ldrs: [], bumpers: [], buttons: [], leds: [], buzzer: null, servo: null, color: false, ir: null });
  const comps = circuit?.components || [];
  const board = comps.find((c) => BOARDS.includes(c.type));
  if (!board) return none('Devrede Arduino Uno, Nano ya da ESP32 yok.');
  const net = compile(circuit);
  const nodeOf = (c, t) => {
    const n = net.compNodes.get(c.id)?.nodes[t];
    return n == null ? null : net.netOf(n);
  };
  const byName = (c, name) => {
    const t = circuit.terminalsOf(c).findIndex((p) => p.name === name);
    return t < 0 ? null : nodeOf(c, t);
  };
  // kart pini: ağ → pin adı ("5", "A0"); güç pinleri sayılmaz
  const pinOf = new Map();
  circuit.terminalsOf(board).forEach((p, t) => {
    const nm = String(p.name).replace(/^(D|GPIO|IO)(?=\d)/, '');
    if (!/^(A?\d+)$/.test(nm)) return;
    const n = nodeOf(board, t);
    if (n != null && n > -1 && !pinOf.has(n)) pinOf.set(n, nm);
  });
  const boardPin = (n) => (n != null && n > -1 ? pinOf.get(n) ?? null : null);
  const map = autoMap(circuit);
  const get = (id) => comps.find((c) => c.id === id);
  const out = { ...none(null), ok: true, board: board.type, boardId: board.id };

  // motorlar: L298N'nin A ve B kanalı hangi tekere, hangi yönde bağlı?
  const drv = comps.find((c) => c.type === 'l298n');
  const chan = drv && [
    { en: boardPin(byName(drv, 'ENA')), a: boardPin(byName(drv, 'IN1')), b: boardPin(byName(drv, 'IN2')), o1: byName(drv, 'OUT1'), o2: byName(drv, 'OUT2') },
    { en: boardPin(byName(drv, 'ENB')), a: boardPin(byName(drv, 'IN3')), b: boardPin(byName(drv, 'IN4')), o1: byName(drv, 'OUT3'), o2: byName(drv, 'OUT4') },
  ];
  const wheel = (id) => {
    const m = get(id);
    if (!m || !chan) return null;
    const p = nodeOf(m, 0);
    const n = nodeOf(m, 1);
    for (const c of chan) {
      if (c.en == null || c.a == null || c.b == null) continue;
      if (p === c.o1 && n === c.o2) return { en: c.en, fwd: c.a, back: c.b };
      if (p === c.o2 && n === c.o1) return { en: c.en, fwd: c.b, back: c.a };
    }
    return null;
  };
  out.left = wheel(map.left);
  out.right = wheel(map.right);
  if (!out.left || !out.right) out.why = drv ? 'Motorlar L298N üzerinden karta tam bağlı değil.' : 'Devrede L298N motor sürücü yok.';

  const pinTo = (id, name) => {
    const c = get(id);
    return c ? boardPin(byName(c, name)) : null;
  };
  out.lines = map.lines.map((id) => pinTo(id, 'OUT')).filter(Boolean);
  if (map.arrays[0]) {
    const a = [1, 2, 3, 4, 5].map((k) => pinTo(map.arrays[0], `S${k}`) ?? pinTo(map.arrays[0], `OUT${k}`));
    if (a.every(Boolean)) out.array = a;
  }
  out.sonars = map.sonars.map((id, i) => ({ trig: pinTo(id, 'TRIG'), echo: pinTo(id, 'ECHO'), dir: ['on', 'sag', 'sol'][i] })).filter((s) => s.trig && s.echo);
  out.encoders = map.encoders.map((id) => pinTo(id, 'D0') ?? pinTo(id, 'OUT')).filter(Boolean);
  if (out.encoders.length < 2 || !out.encoders.every((p) => board.type === 'esp32' || p === '2' || p === '3')) out.encoders = [];
  if (map.irs[0]) out.ir = pinTo(map.irs[0], 'OUT') ?? pinTo(map.irs[0], 'VO');
  out.color = map.colors.length > 0;

  // iki uçlu parçalar: bir ucu karta, öbür ucu (ya da direnç üzerinden) GND'ye gidenler
  const twoPin = (c) => [0, 1].map((t) => boardPin(nodeOf(c, t))).find(Boolean) ?? null;
  const through = (c) => {
    // seri dirençle bağlı LED: direncin öbür ucundaki kart pini
    const d = twoPin(c);
    if (d) return d;
    const nets = [0, 1].map((t) => nodeOf(c, t));
    for (const r of comps.filter((x) => x.type === 'resistor')) {
      const rn = [0, 1].map((t) => nodeOf(r, t));
      for (const k of [0, 1]) if (nets.includes(rn[k]) && boardPin(rn[1 - k])) return boardPin(rn[1 - k]);
    }
    return null;
  };
  out.leds = comps.filter((c) => c.type === 'led').map((c) => ({ label: c.label, pin: through(c), color: c.props?.color })).filter((l) => l.pin);
  const bz = comps.find((c) => c.type === 'buzzer' || c.type === 'piezo');
  if (bz) out.buzzer = twoPin(bz);
  out.bumpers = map.bumpers.map((id) => {
    const c = get(id);
    for (let t = 0; t < circuit.terminalsOf(c).length; t++) {
      const p = boardPin(nodeOf(c, t));
      if (p) return p;
    }
    return null;
  }).filter(Boolean);
  out.buttons = comps.filter((c) => c.type === 'button').map((c) => {
    for (let t = 0; t < circuit.terminalsOf(c).length; t++) {
      const p = boardPin(nodeOf(c, t));
      if (p) return p;
    }
    return null;
  }).filter(Boolean);
  out.ldrs = map.ldrs.map((id) => twoPin(get(id))).filter(Boolean);
  const sv = comps.find((c) => c.type === 'servo');
  if (sv) out.servo = pinTo(sv.id, 'SİNYAL');
  return out;
}
