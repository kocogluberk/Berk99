// Anahtarlamalı güç kaynağı entegrelerinin 3B modelleri: LM2575 TO-220-5, diğerleri DIP (üst baskı modele göre).
import { dipWith } from './passive.js';
import { pentawatt } from './r5b.js';

const UC = (m) => ({ lines: [`${m}N`], sub: '2341 KH', logo: 'TI' });
const LM = { 3.3: 'T-3.3', 5: 'T-5.0', 12: 'T-12', 15: 'T-15', ADJ: 'T-ADJ' };

export const MODELS = {
  lm2575: { build: (c) => pentawatt(c, { logo: 'NS', lines: ['LM2575', LM[c.props?.vout] || LM[5]], sub: 'JM42AB P+' }) },
  // kılıf üstündeki yazı seçilen türe göre değişir (schema: rebuild)
  uc3843: { build: (c) => dipWith({ uc3843: UC(c.props?.model || 'UC3843') })(c) },
  tl494: { build: dipWith({ tl494: { lines: ['TL494CN'], sub: '2338 E4', logo: 'TI' } }) },
  mc34063: { build: dipWith({ mc34063: { lines: ['34063AP1'], sub: 'AWL 2340G', logo: 'ON' } }) },
};
