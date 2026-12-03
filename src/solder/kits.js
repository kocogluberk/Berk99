// Baskı devre (PCB) kitleri: ızgara üzerinde parça yerleri (beyaz baskı) ve bakır izler.
// Parça yerleri { ref, type, props, at: [sütun, satır] (1. bacağın deliği), rot } ile verilir; bacakların hangi
// deliğe düştüğü parça tanımındaki terminallerden hesaplanır. İzler (nets) "REF.bacak" ya da "@sütun,satır" ile.
// Pil kartın dışında durur, kablolarla "+" / "−" pedlerine lehimlenir.

export const KITS = {
  led: {
    name: 'LED + direnç',
    cols: 14,
    rows: 8,
    title: 'LED-1',
    footprints: [
      { ref: 'R1', type: 'resistor', props: { resistance: 470 }, at: [3, 3], rot: 0 },
      { ref: 'D1', type: 'led', props: { color: 'red' }, at: [9, 3], rot: 0 },
    ],
    pads: [
      { name: '+', at: [1, 6] },
      { name: '−', at: [12, 6] },
    ],
    nets: [
      ['+', 'R1.1'],
      ['R1.2', 'D1.1'],
      ['D1.2', '−'],
    ],
  },
  flasher: {
    name: '555 flaşör',
    cols: 20,
    rows: 12,
    title: 'FLASH-555',
    footprints: [
      { ref: 'U1', type: 'ne555', props: {}, at: [8, 8], rot: 0 },
      { ref: 'R1', type: 'resistor', props: { resistance: 1000 }, at: [2, 0], rot: 0 },
      { ref: 'R2', type: 'resistor', props: { resistance: 47000 }, at: [8, 0], rot: 0 },
      { ref: 'C1', type: 'electrolytic', props: { capacitance: 10 }, at: [3, 10], rot: 0 },
      { ref: 'R3', type: 'resistor', props: { resistance: 470 }, at: [13, 10], rot: 0 },
      { ref: 'D1', type: 'led', props: { color: 'green' }, at: [17, 6], rot: 1 },
    ],
    pads: [
      { name: '+', at: [1, 4] },
      { name: '−', at: [18, 1] },
    ],
    nets: [
      ['+', 'R1.1', 'U1.VCC', 'U1.RESET'],
      ['R1.2', 'R2.1', 'U1.DIS'],
      ['R2.2', 'U1.THR', 'U1.TRIG', 'C1.+'],
      ['C1.−', 'U1.GND', 'D1.2', '−'],
      ['U1.OUT', 'R3.1'],
      ['R3.2', 'D1.1'],
    ],
  },
  switch: {
    name: 'Transistörlü anahtar',
    cols: 16,
    rows: 10,
    title: 'NPN-SW',
    footprints: [
      { ref: 'S1', type: 'button', props: {}, at: [2, 2], rot: 0 },
      { ref: 'R1', type: 'resistor', props: { resistance: 10000 }, at: [2, 5], rot: 0 },
      { ref: 'Q1', type: 'npn', props: {}, at: [8, 5], rot: 0 },
      { ref: 'R2', type: 'resistor', props: { resistance: 470 }, at: [9, 1], rot: 0 },
      { ref: 'D1', type: 'led', props: { color: 'yellow' }, at: [14, 4], rot: 1 },
    ],
    pads: [
      { name: '+', at: [1, 8] },
      { name: '−', at: [14, 8] },
    ],
    nets: [
      ['+', 'S1.1', 'R2.1'],
      ['S1.2', 'R1.1'],
      ['R1.2', 'Q1.B'],
      ['R2.2', 'D1.1'],
      ['D1.2', 'Q1.C'],
      ['Q1.E', '−'],
    ],
  },
};
