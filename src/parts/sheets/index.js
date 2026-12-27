// Ayrıntılı teknik bilgi kartları — kart açılınca tembel yüklenir (açılış paketini büyütmez).
//
// Her parça türü için isteğe bağlı alanlar (hepsi Türkçe, düz metin; HTML yok):
//   overview:  ['paragraf', ...]           ayrıntılı tanıtım (ne işe yarar, iç yapı, nerede kullanılır)
//   specsMore: [['Parametre', 'Değer'], ...]   temel teknik değerler tablosuna eklenen satırlar
//   absmax:    [['Parametre', 'Değer'], ...]   mutlak en yüksek değerler (aşılırsa kalıcı hasar)
//   elec:      [['Parametre', 'Koşul', 'min', 'tip', 'maks', 'Birim'], ...]   elektriksel karakteristikler ('—' boş)
//   formulas:  [{ name, expr, note }]       tasarım formülleri
//   example:   { title, given: ['...'], steps: ['...'], result }   çözümlü tasarım örneği
//   code:      { lang: 'cpp' | 'python', title, src }   Arduino / MicroPython örneği
//   test:      ['adım', ...]                multimetre / basit ölçümle sağlamlık testi
//   trouble:   [['Belirti', 'Olası neden ve çözüm'], ...]
//   equiv:     [['Parça', 'Fark / ne zaman seçilir'], ...]   eşdeğer ve alternatifler
//   package:   [['Özellik', 'Değer'], ...]   kılıf, ölçüler, bacak aralığı, ağırlık
//   sim:       'Simülatörün neyi modellediği, neyi modellemediği'
//   usageMore / cautionsMore: ['...']        temel listelere eklenen maddeler
import { MORE as BASIC } from './basic.js';
import { MORE as SEMI } from './semi.js';
import { MORE as ICS } from './ics.js';
import { MORE as OUT } from './out.js';
import { MORE as MOD1 } from './mod1.js';
import { MORE as MOD2 } from './mod2.js';
import { MORE as R4A } from './r4a.js';
import { MORE as R4B } from './r4b.js';
import { MORE as R4C } from './r4c.js';
import { MORE as R5A } from './r5a.js';
import { MORE as R5B } from './r5b.js';
import { MORE as SMPS } from './smps.js';
import { MORE as R5C } from './r5c.js';
import { MORE as R5D } from './r5d.js';
import { MORE as R5E } from './r5e.js';
import { MORE as R5F } from './r5f.js';

export const MORE = { ...BASIC, ...SEMI, ...ICS, ...OUT, ...MOD1, ...MOD2, ...R4A, ...R4B, ...R4C, ...R5A, ...R5B, ...R5C, ...R5D, ...R5E, ...R5F, ...SMPS };

export function moreOf(type) {
  return MORE[type] || null;
}
