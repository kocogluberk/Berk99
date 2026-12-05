// Seviye 13 — Lehim
// Havya kipiyle gerçek lehim tekniği: güvenlik ve ekipman, iyi eklem, hatalı eklemler, PCB kiti, sökme ve tamir.
import { first, lit, I, sketch, sym, preset } from './kit.js';
import { loadDesign } from '../pcb/place.js';
import { runDrc } from '../pcb/drc.js';
import { protoBench, placeKit, kitPad } from '../solder/bench.js';
import { solderPerfect, applyGrade, boardSummary, isSolderable, solderedLegs, occupants } from '../solder/board.js';

/** Kaydedilmiş PCB tasarımı devreyle güncel ve DRC'si temiz mi */
function pcbClean(x) {
  if (!x.circuit.pcb?.tracks?.length) return false;
  const d = loadDesign(x.circuit, x.circuit.pcb);
  return !d.stale && runDrc(d).length === 0;
}

// ------------------------------------------------------------------ ortak kurulumlar (projeler ve görevler de kullanır)

/** Delikli pertinaks + n direnç (lehimsiz) */
export function perfResistors(n = 3) {
  const b = protoBench('perfboard', { size: '20x14' });
  const rows = ['C', 'F', 'I', 'L', 'N'];
  for (let i = 0; i < n; i++) {
    const r = rows[i % rows.length];
    const col = i < 5 ? 4 : 12;
    b.put('resistor', { resistance: [220, 470, 1000, 2200, 4700][i % 5] }, `${r}${col}`, `${r}${col + 4}`);
  }
  b.c.name = 'İlk eklemler';
  return b;
}

/** Şeritli pertinaksta pil + direnç + LED (lehimsiz). Pil + → A şeridi, R A3–E3, LED E8–G8, pil − → G şeridi */
export function stripLed({ resistance = 470, soldered = false } = {}) {
  const b = protoBench('stripboard', { size: '20x14' });
  const bat = b.c.addComponent('battery', { voltage: 5 }, { x: -8, z: 0 }, 1);
  b.put('resistor', { resistance }, 'A3', 'E3');
  b.put('led', { color: 'red' }, 'E8', 'G8');
  b.wire({ id: bat.id, t: 0 }, 'A1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'G1', 'black');
  if (soldered) solderPerfect(b.c, b.bb);
  b.c.name = 'LED + direnç (şeritli pertinaks)';
  return b;
}
const H = (b, name) => b.hole(name).ref.t;

/** Arızalı kart: soğuk eklem (E8), LED'i kısa devre eden köprü (E10–F10–G10) */
export function faultyStrip() {
  const b = stripLed({ soldered: true });
  applyGrade(b.bb, H(b, 'E8'), 'cold');
  applyGrade(b.bb, H(b, 'E10'), 'bridge', H(b, 'F10'));
  applyGrade(b.bb, H(b, 'G10'), 'bridge', H(b, 'F10'));
  b.c.name = 'Arızalı kart: soğuk eklem ve köprü';
  return b;
}

/** Tamir kartı: kalkmış ped (G8, LED katodu) ve yanlış direnç (4,7 kΩ) */
export function repairStrip() {
  const b = stripLed({ resistance: 4700, soldered: true });
  applyGrade(b.bb, H(b, 'G8'), 'burnt');
  b.c.name = 'Tamir: kalkmış ped ve yanlış direnç';
  return b;
}

/** Arızalı kart (görev): soğuk eklem + köprü + kalkmış ped */
export function brokenBoard() {
  const b = faultyStrip();
  applyGrade(b.bb, H(b, 'A3'), 'burnt');
  b.c.name = 'Arızalı kart: tamir et';
  return b;
}

/** PCB kiti + parçaları yerinde + pil kablolu (lehimsiz) */
export function kitBoard(kit = 'led', voltage = 9) {
  const b = protoBench('pcbkit', { kit });
  const parts = placeKit(b);
  const bat = b.c.addComponent('battery', { voltage }, { x: b.bb.pos.x - 8, z: 0 }, 1);
  b.c.addWire({ id: bat.id, t: 0 }, kitPad(b, '+'), 0xdc2626);
  b.c.addWire({ id: bat.id, t: 1 }, kitPad(b, '−'), 0x18181b);
  b.c.name = { led: 'LED kiti (PCB)', flasher: '555 flaşör kiti (PCB)', switch: 'Transistörlü anahtar kiti (PCB)' }[kit];
  return { ...b, parts, bat, c: b.c, bb: b.bb };
}

// ------------------------------------------------------------------ kontrol yardımcıları

export const board = (x) => x.circuit.components.find(isSolderable);
export const summary = (x) => {
  const b = board(x);
  return b ? boardSummary(x.circuit, b) : { total: 0, good: 0, cold: 0, little: 0, much: 0, bridge: 0, burnt: 0, none: 0, harmlessBridge: 0, ok: 0, problems: 0 };
};
const jointAt = (x, name) => {
  const b = board(x);
  if (!b) return null;
  const i = x.circuit.terminalsOf(b).findIndex((t) => t.name === name);
  return b.props.joints?.[i] || null;
};
const connects = (j) => !!j && !j.lifted && ['good', 'little', 'much', 'bridge'].includes(j.q);
const harmfulBridges = (x) => {
  const s = summary(x);
  return s.bridge - s.harmlessBridge;
};
/** Dolu deliklerin hepsi bağlı mı (lehimsiz / soğuk / kalkmış yok) */
const allConnected = (x) => {
  const s = summary(x);
  const b = board(x);
  return !!b && occupants(x.circuit, b).size > 0 && s.cold + s.none + s.burnt === 0;
};

const SOLDER_FIG = sketch(
  `<rect x="40" y="112" width="300" height="14" class="sk-s"/>
  <rect x="160" y="104" width="60" height="8" class="sk-d"/>
  <path d="M190 20 V150" class="sk-s"/>
  <path d="M150 108 Q190 60 230 108" class="sk-s"/>
  ${sym.text(190, 14, 'bacak', 'sk-t')}
  ${sym.text(285, 104, 'ped (bakır)', 'sk-t')}
  ${sym.text(285, 140, 'kart', 'sk-t')}
  ${sym.text(112, 78, 'içbükey eklem', 'sk-t')}`,
  380,
  160,
);

// ------------------------------------------------------------------ dersler

export const L13 = [
  // ------------------------------------------------------------------ 13.1
  {
    id: 'l13-guvenlik',
    level: 13,
    title: '13.1 Havya, lehim ve güvenlik',
    tagline: 'Isı, alaşım ve flux',
    duration: '15 dk',
    parts: ['Delikli pertinaks', 'Direnç', 'Havya istasyonu'],
    goals: ['Havya istasyonunun parçalarını tanımak', 'Lehim alaşımlarının erime noktalarını bilmek', 'Güvenli çalışma kurallarını uygulamak'],
    theory: [
      { p: '**Lehim**, iki metali (parça bacağı ve karttaki bakır **ped**) kendisinden daha düşük sıcaklıkta eriyen bir alaşımla birleştirmektir. Eriyen lehim iki yüzeyi de **ıslatır**, soğuyunca hem mekanik hem elektriksel bağlantı kurar.' },
      { h: 'Ekipman' },
      { list: ['**Havya istasyonu**: sıcaklığı ayarlanabilen uç (genelde 300–350 °C).', '**Lehim teli**: içinde **flux** (reçine) bulunan ince alaşım tel.', '**Pompa ve fitil**: sökmek için.', '**Yan keski**, pense, büyüteç, duman emici.'] },
      { table: { head: ['Alaşım', 'Erime', 'Önerilen uç'], rows: [['Sn63Pb37 (kurşunlu)', '183 °C', '300–330 °C'], ['SAC305 (kurşunsuz)', '217 °C', '340–370 °C']] } },
      { h: 'Flux ne işe yarar?' },
      { p: 'Bakır havayla temas edince ince bir **oksit** tabakası oluşur; lehim oksite yapışmaz. Flux ısınınca oksidi çözer ve lehimin akmasını sağlar. Isıtırken çıkan beyaz duman flux’tır — **solunmamalıdır**.' },
      { box: 'warn', text: 'Uç 300 °C’nin üstündedir: havyayı yalnız sapından tut, kullanmadığında **standına** koy. Gözlük tak, odayı havalandır, kurşunlu lehimden sonra ellerini yıka.' },
      { box: 'tip', text: 'Simülasyonda sol raydaki **Havya** aracını seç (kısayol **5**). Lehim istasyonu kartında sıcaklığı ayarla; uç birkaç saniyede ısınır.' },
    ],
    setup: () => perfResistors(1).c,
    setupText: 'Delikli pertinaksa bir direnç takılı, henüz lehimlenmedi.',
    steps: [
      { kind: 'predict', text: 'Kurşunlu **Sn63Pb37** lehim kaç °C’de erir?', options: ['120 °C', '183 °C', '217 °C', '330 °C'], answer: 1, why: 'Sn63Pb37 ötektik alaşımdır: 183 °C’de bir anda erir/donar. Kurşunsuz SAC305 217 °C’de erir.' },
      { kind: 'observe', text: '**Havya** aracını seç; istasyon kartındaki uç sıcaklığının ayara (330 °C) yükselmesini izle.', why: 'Gerçek havya da açıldıktan sonra 20–60 sn’de ısınır. Soğuk uçla lehim yapılamaz.' },
      { text: 'Direncin bir bacağına havyayı **basılı tut** (1–2 sn), sonra **Tel ver** ile (bilgisayarda S tuşu da olur) kısa süre tel ver, önce teli sonra havyayı çek: ilk **iyi eklem**.', hint: 'Pede ve bacağa birlikte dokun. Isıtma çubukları erime çizgisini geçince tel ver.', check: (x) => summary(x).good >= 1, why: 'Ped ve bacak erime noktasını geçtiği için lehim ikisini de ıslattı.' },
      { kind: 'predict', text: 'Isıtırken yükselen beyaz duman nedir?', options: ['Buharlaşan lehim', 'Yanan flux', 'Kartın erimesi', 'Su buharı'], answer: 1, why: 'Teldeki reçine (flux) yanarak oksidi temizler; dumanı solunmamalıdır.' },
    ],
    quiz: [
      { q: 'Lehim neden oksitli bakıra yapışmaz?', options: ['Bakır çok soğuktur', 'Oksit tabakası ıslanmayı engeller', 'Bakır manyetiktir', 'Lehim iletken değildir'], answer: 1, explain: 'Flux oksidi çözerek ıslatmayı mümkün kılar.' },
      { q: 'Havya kullanılmadığında nereye konur?', options: ['Masaya', 'Standına', 'Karta', 'Çekmeceye'], answer: 1, explain: 'Sıcak uç masayı, kabloları ve eli yakar.' },
    ],
    summary: ['Lehim, iki metali daha düşük sıcaklıkta eriyen alaşımla birleştirir.', 'Sn63Pb37 183 °C, SAC305 217 °C’de erir; uç 300–370 °C.', 'Flux oksidi çözer; dumanı solunmaz.'],
    further: 'İstasyonda alaşımı SAC305’e çevir: aynı 330 °C uçla eklemlerin ne kadar yavaş oluştuğunu karşılaştır.',
  },

  // ------------------------------------------------------------------ 13.2
  {
    id: 'l13-eklem',
    level: 13,
    title: '13.2 İyi bir eklem: ısıt → tel ver → çek',
    tagline: 'Volkan biçimli parlak eklem',
    duration: '20 dk',
    parts: ['Delikli pertinaks', '3 direnç'],
    goals: ['Doğru lehim sırasını uygulamak', 'İyi eklemi görünüşünden tanımak', 'Az / fazla lehimden kaçınmak'],
    theory: [
      { p: 'İyi bir eklem için **önce ısı, sonra lehim**: havya ucu pede ve bacağa birlikte dayanır, ikisi de ısınınca tel **eklem ile uç arasına** verilir.' },
      { fig: SOLDER_FIG },
      { list: ['1 · Havyayı ped + bacağa daya (1–2 sn).', '2 · Teli eklem ile uç arasına ver (≈1 sn).', '3 · Önce teli çek.', '4 · Havyayı çek, eklemi soğurken oynatma.'] },
      { h: 'İyi eklem nasıl görünür?' },
      { p: '**Parlak**, pürüzsüz, **içbükey** (volkan/koni biçimli); pedi tamamen kaplar ve bacağı sarar. Top gibi şişkin eklem **fazla**, pedi örtmeyen ince halka **az** lehimdir.' },
      { box: 'life', text: 'Gerçekte lehim kartın **alt** yüzüne yapılır; simülasyonda kolaylık için pedler ve eklemler üst yüzde, bacakların dibinde gösterilir.' },
      { box: 'tip', text: 'İstasyon kartındaki **Lehim** çubuğunda iki işaret vardır: aralarında kalırsan hacim idealdir.' },
    ],
    setup: () => perfResistors(3).c,
    setupText: 'Pertinaksta üç direnç (6 bacak) takılı; hepsini lehimleyeceksin.',
    steps: [
      { text: 'İki bacağı lehimle: **2 iyi eklem**.', check: (x) => summary(x).good >= 2, why: 'Ped ve bacak önce ısındı, lehim akıp ikisini de ıslattı.' },
      { kind: 'predict', text: 'Tel, havya ucuna **ped ısınmadan** verilirse ne olur?', options: ['İyi eklem', 'Soğuk eklem: lehim pede yapışmaz', 'Lehim köprüsü', 'Ped kalkar'], answer: 1, why: 'Lehim uçta erir ama soğuk pede/bacağa değince donar: ıslatma yok, bağlantı yok.' },
      { text: 'Altı bacağın hepsini lehimle; **soğuk, az ya da lehimsiz** eklem kalmasın.', hint: 'Kötü bir eklemi yeniden ısıtıp biraz tel vererek düzeltebilirsin.', check: (x) => summary(x).good + summary(x).much >= 6 && summary(x).cold + summary(x).none + summary(x).little === 0, why: 'Her bacak pedine sağlam bağlandı.' },
      { kind: 'observe', text: 'Eklemlerden birine yakından bak: parlak ve konik mi? İstasyon kartındaki **inceleme** ne diyor?', why: 'Görsel muayene, gerçek üretimde de ilk kalite kontrol adımıdır.' },
    ],
    quiz: [
      { q: 'Doğru lehim sırası hangisi?', options: ['Tel ver → ısıt', 'Isıt → tel ver → teli çek → havyayı çek', 'Havyayı çek → teli çek', 'Teli uca erit → pede sür'], answer: 1, explain: 'Önce ısı, sonra lehim; önce tel, sonra havya çekilir.' },
      { q: 'İyi eklemin biçimi?', options: ['Top', 'İçbükey koni (volkan)', 'Düz', 'Delikli'], answer: 1, explain: 'Islanmış lehim pede ve bacağa doğru içbükey yayılır.' },
    ],
    summary: ['Isıt → tel ver → teli çek → havyayı çek.', 'İyi eklem: parlak, içbükey, pedi kaplar.', 'Az lehim zayıf, fazla lehim şüphelidir.'],
    further: 'Uç tipini **Konik (ince)** yap: ince uç daha az ısı taşıdığı için ısıtma süresi uzar.',
  },

  // ------------------------------------------------------------------ 13.3
  {
    id: 'l13-hatalar',
    level: 13,
    title: '13.3 Hatalı eklemler: soğuk eklem ve köprü',
    tagline: 'Tanı, açıkla, düzelt',
    duration: '20 dk',
    parts: ['Şeritli pertinaks', 'LED', 'Direnç', 'Pil'],
    goals: ['Soğuk eklemi ve lehim köprüsünü tanımak', 'Hatanın devreye etkisini açıklamak', 'Yeniden ısıtma ve fitil ile düzeltmek'],
    theory: [
      { p: '**Şeritli pertinaksta** her satır bir bakır şerittir: aynı satırdaki delikler zaten bağlıdır. Bu kartta LED’in iki bacağı **E** ve **G** şeritlerinde.' },
      { table: { head: ['Hata', 'Görünüş', 'Etkisi', 'Düzeltme'], rows: [['Soğuk eklem', 'Mat, gri, topak', 'Bağlantı yok (açık devre)', 'Yeniden ısıt, gerekirse flux'], ['Köprü', 'İki pedi birleştiren damla', 'Kısa devre', 'Fitil + havya'], ['Fazla lehim', 'Top', 'Bağlı ama şüpheli', 'Fitille fazlayı al'], ['Az lehim', 'İnce halka', 'Zayıf', 'Biraz tel ekle']] } },
      { h: 'Soğuk eklem neden olur?' },
      { p: 'Ped ya da bacak erime sıcaklığına çıkmadan tel verilirse lehim yalnız uçta erir, soğuk metale değince hemen donar. Yüzeyleri **ıslatmaz**: dışarıdan bağlı görünür ama akım geçmez — en sinsi arızadır.' },
      { h: 'Köprü' },
      { p: 'Fazla lehim komşu pede taşarsa iki ayrı noktayı birleştirir. Bu kartta E–F–G şeritleri köprülenmiş: LED’in iki bacağı **kısa devre** oldu, akım LED yerine köprüden geçiyor.' },
      { box: 'tip', text: '**Fitil** aracını seç ve köprüye basılı tut: eriyen lehim bakır örgüye çekilir. Soğuk eklemi düzeltmek için **Havya** ile 2 sn ısıt, az tel ver.' },
    ],
    setup: () => faultyStrip().c,
    setupText: 'LED devresi lehimlenmiş ama çalışmıyor: kartta bir soğuk eklem ve bir lehim köprüsü var.',
    steps: [
      { kind: 'observe', text: 'Simülasyonu çalıştır: LED yanmıyor. İstasyon kartındaki **kart özetinde** hangi hatalar var?', why: 'Özet: 1 soğuk eklem, 2 köprü. Önce arızayı bulmak, sonra düzeltmek.' },
      { text: '**Soğuk eklemi** (LED anodu, E8) yeniden ısıtarak düzelt.', hint: 'Havya ile E8’e 2 sn basılı tut, kısa tel ver. İstasyon incelemesi “İyi eklem” demeli.', check: (x) => summary(x).cold === 0 && connects(jointAt(x, 'E8')), why: 'Yeniden ısıtınca lehim ped ve bacağı ıslattı: bağlantı kuruldu.' },
      { text: '**Köprüyü** fitille temizle (E10 ve G10).', hint: 'Fitil aracını seç, E10’a basılı tut; lehim örgüye çekilince G10 için tekrarla.', check: (x) => harmfulBridges(x) === 0, why: 'E ve G şeritleri artık ayrı: LED’in uçları kısa devre değil.' },
      { text: 'LED yansın.', check: (x) => lit(x, first(x, 'led')), why: 'Akım + → A şeridi → direnç → E şeridi → LED → G şeridi → −.' },
      { kind: 'predict', text: 'Köprü varken LED neden yanmıyordu?', options: ['Pil bitti', 'Akım LED yerine köprüden geçti (kısa devre)', 'LED ters', 'Direnç yandı'], answer: 1, why: 'Köprünün direnci ~0 Ω: LED’in uçları arasında gerilim kalmaz.' },
    ],
    quiz: [
      { q: 'Soğuk eklem devrede neye yol açar?', options: ['Kısa devre', 'Açık devre (bağlantı yok)', 'Daha fazla akım', 'Hiçbir şey'], answer: 1, explain: 'Islanma olmadığı için metal temas yoktur.' },
      { q: 'Lehim köprüsü nasıl temizlenir?', options: ['Daha çok lehim ekle', 'Fitil + havya', 'Su', 'Zımpara'], answer: 1, explain: 'Bakır örgü kılcallıkla eriyik lehimi emer.' },
    ],
    summary: ['Soğuk eklem: mat, topak, açık devre.', 'Köprü: komşu pedler arasında kısa devre.', 'Yeniden ısıt + flux; köprüye fitil.'],
    further: 'Bilerek bir köprü yap (komşu iki pede bol tel ver) ve multimetreyle iki şerit arasını ölç.',
  },

  // ------------------------------------------------------------------ 13.4
  {
    id: 'l13-kit',
    level: 13,
    title: '13.4 İlk PCB kiti: LED + direnç',
    tagline: 'Baskı devreye lehimle, çalıştır',
    duration: '20 dk',
    parts: ['PCB kiti', 'LED', 'Direnç', '9 V pil'],
    goals: ['Beyaz baskıyı (silkscreen) okumak', 'Kablo uçlarını pede lehimlemek', 'Kiti tamamlayıp çalıştırmak'],
    theory: [
      { p: '**Baskı devre kartında (PCB)** bağlantılar hazır bakır izlerle yapılmıştır; yeşil **lehim maskesi** izleri örter, yalnız pedler açıktır. **Beyaz baskı** her parçanın yerini ve yönünü gösterir.' },
      { list: ['**R1**: direnç — yönü yoktur.', '**D1**: LED — **+** işaretli delik anottur (uzun bacak).', '**+ / −**: besleme pedleri; pil kabloları buraya lehimlenir.'] },
      { h: 'Kablo lehimlemek' },
      { p: 'Kablo ucu da bir bacak gibidir: pedi ve teli birlikte ısıt, lehim ver. Lehimsiz kablo ucu devreye **bağlı değildir**.' },
      { box: 'tip', text: 'Kit işlerinde alçak parçalar önce lehimlenir (dirençler), sonra yüksek olanlar (LED, kondansatör).' },
      { box: 'life', text: 'Hobi kitleri lehimi öğrenmenin en iyi yoludur: izler hazır olduğundan hatalar yalnız eklemlerden gelir.' },
    ],
    setup: () => kitBoard('led').c,
    setupText: 'LED kiti: R1 ve D1 yerlerine takılı, pil kabloları + ve − pedlerine değiyor; hiçbir şey lehimli değil.',
    steps: [
      { text: 'Pil kablolarının uçlarını **+** ve **−** pedlerine lehimle.', check: (x) => {
        const b = board(x);
        if (!b) return false;
        const pads = x.circuit.wires.flatMap((w) => [w.a, w.b]).filter((e) => e.id === b.id);
        return pads.length >= 2 && pads.every((e) => connects(b.props.joints?.[e.t]));
      }, why: 'Kablo uçları artık pede bağlı.' },
      { text: 'R1 ve D1’in dört bacağını lehimle: LED yansın.', check: (x) => lit(x, first(x, 'led')) && allConnected(x), why: 'Akım + pedinden iz → R1 → iz → D1 → iz → − pedine akıyor.' },
      { kind: 'calc', text: 'LED akımı kaç mA? (9 V, 470 Ω, V_f ≈ 1,9 V)', unit: 'mA', answer: (9 - 1.9) / 470 * 1000, tol: 0.1, why: '(9 − 1,9) / 470 ≈ 15 mA.' },
      { kind: 'predict', text: 'D1 ters takılıp lehimlenseydi ne olurdu?', options: ['Yine yanardı', 'Yanmazdı: ters polarma', 'Yanardı ama sönük', 'Patlardı'], answer: 1, why: 'LED diyottur: ters yönde akım geçirmez. Söküp çevirmek gerekirdi.' },
    ],
    quiz: [
      { q: 'PCB’de yeşil tabaka nedir?', options: ['Bakır', 'Lehim maskesi', 'Flux', 'Boya'], answer: 1, explain: 'Maske izleri korur, lehimin yalnız pedlere tutunmasını sağlar.' },
      { q: 'Beyaz baskı neyi gösterir?', options: ['Akım yönünü', 'Parça yerini, adını ve yönünü', 'Gerilimi', 'Hiçbir şeyi'], answer: 1, explain: 'Silkscreen montaj kılavuzudur.' },
    ],
    summary: ['PCB: hazır izler, maske, beyaz baskı.', 'Kablo uçları da lehimlenir.', 'Yönlü parçalara (LED, elektrolitik) dikkat.'],
    further: 'Projeler → Lehim atölyesi → **555 flaşör kiti**: 18 eklemli daha büyük bir kit.',
  },

  // ------------------------------------------------------------------ 13.5
  {
    id: 'l13-sokme',
    level: 13,
    title: '13.5 Sökme ve tamir',
    tagline: 'Pompa, fitil ve jumper kablo',
    duration: '25 dk',
    parts: ['Şeritli pertinaks', 'LED', 'Direnç', 'Kablo'],
    goals: ['Lehimli parçayı pompa ya da fitille sökmek', 'Kalkmış pedi jumper kabloyla onarmak', 'Yanlış parçayı değiştirmek'],
    theory: [
      { p: 'Lehimli bir parça çekilerek çıkarılamaz: önce **lehim alınmalıdır**.' },
      { list: ['**Pompa**: eklemi erit, pompanın ucunu daya, düğmeye bas — vakum eriyik lehimi çeker.', '**Fitil**: bakır örgüyü ekleme koy, üstüne havyayla bastır — lehim örgüye emilir.'] },
      { h: 'Kalkmış ped' },
      { p: 'Ped uzun süre aşırı ısıtılırsa yapıştırıcısı bozulur ve bakır karttan **kalkar**; bacak artık izden kopuktur. Onarım: bacaktan, aynı bağlantıdaki başka bir noktaya **jumper kablo** çekip lehimlemek.' },
      { box: 'warn', text: 'Pedi kaldırmamak için: sıcaklığı gereğinden yüksek tutma, bir eklemi 4–5 sn’den uzun ısıtma; olmazsa soğumasını bekleyip tekrar dene.' },
      { box: 'tip', text: 'Kablo aracıyla LED’in bacağına (metal uç) tıklayıp G şeridindeki boş bir deliğe (ör. G5) kablo çek, sonra G5’i lehimle.' },
    ],
    setup: () => repairStrip().c,
    setupText: 'LED devresinde iki sorun var: LED katodunun pedi (G8) kalkmış ve direnç yanlış (4,7 kΩ).',
    steps: [
      { text: 'Kalkmış pedi **jumper kabloyla** onar: LED’in katot bacağından G şeridindeki başka bir deliğe kablo çek ve o ucu lehimle. LED (sönük de olsa) ışık versin.', hint: 'Kablo aracı → LED’in sağ bacağı (katot) → G5. Sonra Havya ile G5’i lehimle.', check: (x) => I(x, first(x, 'led')) > 0.0003, why: 'Akım artık LED katodundan kabloyla G şeridine geçiyor.' },
      { text: '**R1’i sök**: iki eklemini pompa ya da fitille temizle.', hint: 'Pompa aracı → A3’e basılı tut (lehim erisin) → bırak. E3 için tekrarla.', check: (x) => solderedLegs(x.circuit, first(x, 'resistor')).length === 0, why: 'Bacaklar serbest: gerçekte parça artık çekilip çıkarılabilir.' },
      { text: 'R1’i **470 Ω** yap ve yeniden lehimle: LED parlak yansın.', hint: 'Seç aracıyla R1’e tıkla, direnci 470 Ω yap; sonra Havya ile A3 ve E3’ü lehimle.', check: (x) => first(x, 'resistor').props.resistance <= 680 && lit(x, first(x, 'led'), 0.005), why: '(5 − 1,9) / 470 ≈ 6,6 mA.' },
      { kind: 'predict', text: 'Pompa eklem **soğukken** kullanılırsa ne olur?', options: ['Lehimi çeker', 'Hiçbir şey: katı lehim çekilemez', 'Pedi koparır', 'Kartı deler'], answer: 1, why: 'Pompa yalnız eriyik lehimi vakumla çekebilir.' },
    ],
    quiz: [
      { q: 'Kalkmış ped nasıl onarılır?', options: ['Daha çok lehim', 'Bacaktan doğru noktaya jumper kablo', 'Yapıştırıcı', 'Onarılamaz'], answer: 1, explain: 'Kopan bağlantı bir kabloyla yeniden kurulur.' },
      { q: 'Fitil ne zaman tercih edilir?', options: ['Köprü ve ince temizlik için', 'Isıtmak için', 'Kesmek için', 'Hiçbir zaman'], answer: 0, explain: 'Fitil yüzeydeki ince lehimi ve köprüleri temizlemekte çok etkilidir.' },
    ],
    summary: ['Sökme: pompa (vakum) ya da fitil (emici örgü).', 'Kalkmış ped → jumper kablo.', 'Aşırı ısıdan kaçın: kısa ve yeterli ısıtma.'],
    further: 'Projeler → Lehim atölyesi → **Arızalı kart: tamir et** görevini dene.',
  },
  // ------------------------------------------------------------------ 13.6
  {
    id: 'l13-pcb',
    level: 13,
    title: '13.6 Kendi PCB’ni tasarla',
    tagline: 'Devreden üretime hazır Gerber dosyasına',
    duration: '20 dk',
    parts: ['555', 'LED', 'Direnç', 'Kondansatör', '9 V pil'],
    goals: ['Katman, yol genişliği ve açıklık kavramlarını öğrenmek', 'Otomatik yönlendirme ve DRC kullanmak', 'Gerber paketini üretmek'],
    theory: [
      { p: 'Breadboard’da çalışan bir devre, kalıcı hâle getirilmek için **baskı devre kartına (PCB)** aktarılır. Kablo yerine kartın üzerindeki **bakır yollar** bağlantıyı yapar.' },
      { list: ['**Katman**: iki katmanlı kartta üst (kırmızı) ve alt (mavi) bakır vardır; yol katman değiştirirken **via** (kaplamalı küçük delik) kullanır.', '**Yol genişliği**: sinyal yolları 0,4 mm, besleme yolları daha çok akım taşıdığı için 0,8 mm.', '**Açıklık (clearance)**: farklı ağlara ait bakırlar arasında en az 0,3 mm boşluk kalmalıdır.', '**Ratsnest**: henüz yönlendirilmemiş bağlantıları gösteren ince çizgiler.'] },
      { h: 'DRC ve Gerber' },
      { p: '**DRC (tasarım kuralı denetimi)** kısa devre, açıklık ihlali ve bağlanmamış ağları bulur. Temiz bir tasarım **Gerber** dosyalarına (her katman için bir dosya) ve **Excellon** delik dosyasına dönüştürülür; bu ZIP paketi doğrudan kart üreticisine yüklenir.' },
      { box: 'tip', text: 'PCB editörünü üst çubuktaki **Dışa aktar → PCB tasarla (Gerber)…** ile ya da komut paletinden açabilirsin.' },
      { box: 'life', text: 'Hobi üreticileri 100×100 mm’ye kadar 5 kartı birkaç dolara basıyor: tasarladığın kart birkaç gün içinde kapına gelebilir.' },
    ],
    setup: () => preset('555 yanıp sönen LED'),
    setupText: '555 flaşör devresi açık. PCB editörünü açıp kartı tasarla.',
    steps: [
      { text: '**Dışa aktar → PCB tasarla** ile editörü aç ve **Otomatik yönlendir** düğmesine bas: kartta bakır yollar oluşsun.', hint: 'Editör açılınca parçalar kendiliğinden yerleştirilir; yönlendirme birkaç saniye sürebilir.', check: (x) => (x.circuit.pcb?.tracks?.length ?? 0) > 0, why: 'Yönlendirici her ağı en kısa ve kurallara uygun yoldan bağladı.' },
      { text: 'DRC listesi **temiz** olsun: tüm ağlar bağlı, açıklık ihlali yok.', hint: 'Kırmızı ratsnest çizgisi kalırsa parçayı biraz kaydırıp yeniden yönlendir.', check: (x) => pcbClean(x), why: 'Kısa devre, açıklık ihlali ya da bağlanmamış ağ kalmadı: kart üretilebilir.' },
      { text: '**Gerber indir (.zip)** ile üretim paketini kaydet.', check: (x) => !!x.circuit.pcb?.exported && pcbClean(x), why: 'Paket 7 dosya içerir: üst/alt bakır, üst/alt maske, ipek baskı, kart dış hattı ve delikler.' },
      { kind: 'predict', text: 'Bir yol, katman değiştirmek zorunda kalınca ne kullanılır?', options: ['Jumper kablo', 'Via', 'Daha kalın yol', 'Lehim köprüsü'], answer: 1, why: 'Via, iki katmanı birbirine bağlayan kaplamalı deliktir.' },
    ],
    quiz: [
      { q: 'Besleme yolları neden sinyal yollarından kalındır?', options: ['Görünüş için', 'Daha çok akım taşıdıkları için', 'Üretici şart koşar', 'Gerilim yüksek olduğu için'], answer: 1, explain: 'Kalın yolun direnci düşüktür; ısınma ve gerilim düşümü azalır.' },
      { q: 'Gerber paketinde ne yoktur?', options: ['Bakır katmanları', 'Delik dosyası', 'Arduino kodu', 'Kart dış hattı'], answer: 2, explain: 'Gerber yalnızca kartın fiziksel üretim verisidir.' },
    ],
    summary: ['PCB: bakır yollar, via, maske, ipek baskı.', 'DRC temiz olmadan üretime gönderme.', 'Gerber + Excellon ZIP → kart üreticisi.'],
    further: 'Projeler → Entegreler → **Koşan ışık (555 + CD4017)** devresinin kartını tasarla ve 3B önizlemeye bak.',
  },
];

export { stripLed as solderStripLed };
