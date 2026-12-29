// Hazır başlangıç programları: devredeki sensörlere göre anlamlı bir ilk blok programı.
import { emptyProgram, make } from './blocks.js';

const M = (t, a) => make('robot', t, a);
const D = (t, a) => make('drone', t, a);
const cmp = (mk, a, op, b) => mk('karsilastir', { a, op, b });

/** @param p robotProfile() çıktısı */
export function starterRobot(p) {
  const P = emptyProgram('robot');
  if (p?.array) {
    P.vars = ['konum', 'düzelt'];
    P.start = [M('bekle', { s: 1 })];
    P.loop = [
      M('ata', { v: 'konum', x: M('konum') }),
      M('ata', { v: 'düzelt', x: M('hesap', { a: M('deger', { v: 'konum' }), op: '/', b: 40 }) }),
      M('motorlar', { l: M('hesap', { a: 60, op: '+', b: M('deger', { v: 'düzelt' }) }), r: M('hesap', { a: 60, op: '-', b: M('deger', { v: 'düzelt' }) }) }),
    ];
    return P;
  }
  if (p?.lines?.length >= 2) {
    P.start = [M('bekle', { s: 1 })];
    P.loop = [
      M('egerdegil', {
        k: M('cizgi', { y: 'sol' }),
        b: [M('motorlar', { l: 0, r: 60 })],
        e: [M('egerdegil', { k: M('cizgi', { y: 'sag' }), b: [M('motorlar', { l: 60, r: 0 })], e: [M('ileri', { v: 60 })] })],
      }),
    ];
    return P;
  }
  if (p?.sonars?.length) {
    P.start = [M('bekle', { s: 1 })];
    P.loop = [
      M('egerdegil', {
        k: cmp(M, M('mesafe', { y: 'on' }), '<', 25),
        b: [M('geri', { v: 50 }), M('bekle', { s: 0.4 }), M('saga', { v: 50 }), M('bekle', { s: 0.4 })],
        e: [M('ileri', { v: 60 })],
      }),
      M('bekle', { s: 0.05 }),
    ];
    return P;
  }
  P.start = [M('bekle', { s: 1 }), M('tekrar', { n: 4, b: [M('ileri', { v: 60 }), M('bekle', { s: 1 }), M('saga', { v: 50 }), M('bekle', { s: 0.5 })] }), M('dur')];
  return P;
}

export function starterDrone() {
  const P = emptyProgram('drone');
  P.start = [D('kalkis', { h: 3 }), D('git', { x: 6, y: 0, h: 3 }), D('git', { x: 6, y: 6, h: 3 }), D('git', { x: 0, y: 0, h: 3 }), D('in')];
  return P;
}
