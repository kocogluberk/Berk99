// r4 yeni parçaların gerçek ölçülü 3B modelleri (r4b): DIP entegreler gerçek üst baskılarıyla, LM7905 TO-220.
import { dipWith, pkg220 } from './passive.js';

const DIP_MARKS = {
  hc138: { lines: ['SN74HC138N'], sub: 'K2337', logo: 'TI' },
  hc165: { lines: ['SN74HC165N'], sub: 'E4 2341', logo: 'TI' },
  hc4051: { lines: ['74HC4051N'], sub: 'Nexperia 2333' },
  cd4066: { lines: ['CD4066BE'], sub: '2336  G4', logo: 'TI' },
  cd4511: { lines: ['CD4511BE'], sub: '2328  G4', logo: 'TI' },
  cd4040: { lines: ['CD4040BE'], sub: '2342  G4', logo: 'TI' },
  uln2003: { lines: ['ULN2003AN'], sub: '2339 E4', logo: 'TI' },
  ne556: { lines: ['NE556N'], sub: '2331 JN', logo: 'TI' },
  icl7660: { lines: ['ICL7660', 'SCPAZ'], sub: '2324' },
  moc3021: { lines: ['MOC3021'], sub: 'onsemi 337', color: 0xf2f2ee, text: '#2b2b2b' },
  tl074: { lines: ['TL074CN'], sub: '2340 HJ', logo: 'TI' },
};
const dipR4b = dipWith(DIP_MARKS);

export const MODELS = {
  ...Object.fromEntries(Object.keys(DIP_MARKS).map((k) => [k, { build: dipR4b }])),
  lm7905: { build: pkg220(['L7905CV', 'GK 336']) },
};
