// Drone masa projeleri (presets-drone2): kestirim, mikser, alıcı kanalı, eve dönüş, burun yönü, irtifa, telsiz kumanda.
// Her projede davranış ölçülür ve koddaki sabitlerden hesaplanan kuramla karşılaştırılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/presets-drone2.js';
import { PROJECTS as ALL, META as ALL_META, projectInfo } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { EXTRA_EN } from '../src/i18n-extra.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const { PROJECTS: MINE, META, EN, CF, MX, RC, RTH, HDG, ALT, RF } = M;

function setup(bas) {
  const p = MINE.find((q) => q.name.startsWith(bas));
  assert.ok(p, bas);
  const c = p.build();
  const sim = new Simulation(c);
  const boards = c.components.filter((x) => getPart(x.type).board);
  const lab = (l) => {
    const x = c.components.find((q) => q.label === l);
    assert.ok(x, `${bas}: ${l} etiketli parça`);
    return x;
  };
  const R = (comp) => sim.result.comp.get(comp.id);
  const k = {
    c,
    sim,
    boards,
    lab,
    R,
    find: (type) => c.components.find((x) => x.type === type),
    run(s) {
      for (let i = 0; i < Math.round(s * 60); i++) sim.advance(1 / 60);
      return k;
    },
    until(ok, max) {
      const t0 = sim.time;
      while (!ok() && sim.time - t0 < max) sim.advance(1 / 60);
      assert.ok(ok(), `${bas}: ${max} s içinde beklenen olmadı`);
      return sim.time - t0;
    },
    set(l, props) {
      Object.assign((typeof l === 'string' ? lab(l) : l).props, props);
      sim.changed();
      return k;
    },
    out: (i = 0) => sim.states.get(boards[i].id).serial,
    last: (re, i = 0) => {
      const m = k.out(i).join('\n').match(new RegExp(re, 'g'));
      return m ? +m.at(-1).match(new RegExp(re))[1] : NaN;
    },
    all: (re, i = 0) => [...k.out(i).join('\n').matchAll(re)].map((m) => +m[1]),
    mA: (l) => R(lab(l)).I * 1000,
    on: (l) => R(lab(l)).I > 0.003,
    aci: (l) => R(lab(l)).angle,
    hatasiz() {
      for (const b of boards) assert.equal(sim.states.get(b.id).error ?? null, null, `${b.label}: ${sim.states.get(b.id).error?.message}`);
      assert.deepEqual(sim.result.warnings, []);
    },
  };
  return k;
}
const yakin = (a, b, pay, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= pay, `${m}: ${a} ≉ ${b} (±${pay})`);

test('drone2: adlar benzersiz, META, ders ve İngilizcesi tam', () => {
  assert.equal(MINE.length, 7);
  for (const p of MINE) {
    const m = META[p.name];
    assert.equal(p.group, 'Drone');
    assert.equal(ALL.filter((q) => q.name === p.name).length, 1, p.name);
    assert.ok(ALL_META[p.name] === m && [1, 2, 3].includes(m.lvl), p.name);
    assert.ok(/^l21-/.test(m.lesson) && LESSONS.some((l) => l.id === m.lesson), `${p.name}: ders ${m.lesson}`);
    assert.ok(m.desc.length > 60 && /\d/.test(m.desc) && !/NaN|undefined|\d\.\d/.test(m.desc), m.desc);
    assert.ok(EXTRA_EN[p.name] === EN[p.name] && EXTRA_EN[m.desc] === EN[m.desc], `${p.name} İngilizce`);
    assert.ok(!/NaN|undefined|[ğışçöüĞİŞÇÖÜ]/.test(EN[p.name] + EN[m.desc]), EN[m.desc]);
    assert.ok(projectInfo(p).total > 1, p.name);
  }
});

test('drone2: LED’ler seri dirençli, 3,3 V’luk modüller 3V3 ucunda, kabloyla konuşan kartların GND’si ortak', () => {
  for (const p of MINE) {
    const c = p.build();
    const sim = new Simulation(c);
    sim.advance(1 / 60);
    const net = (x, n) => sim.netOfTerm(x, typeof n === 'number' ? n : c.terminalsOf(x).findIndex((t) => t.name === n));
    const boards = c.components.filter((x) => getPart(x.type).board);
    for (const x of c.components) {
      if (x.type === 'led') {
        const n = net(x, 0);
        assert.ok(c.components.some((r) => r.type === 'resistor' && r.props.resistance === 220 && [0, 1].some((t) => net(r, t) === n)), `${p.name}: ${x.label} dirençsiz`);
      }
      if (['bmp280', 'qmc5883', 'nrf24'].includes(x.type)) assert.ok(boards.some((b) => net(b, '3V3') === net(x, 'VCC')), `${p.name}: ${x.label} 3,3 V’ta değil`);
    }
    // telsizle konuşan iki kartın arasında kablo yok; kabloyla konuşanların GND'si ortak olmalı
    if (!c.components.some((x) => x.type === 'nrf24')) for (const b of boards) assert.equal(net(b, 'GND'), net(boards[0], 'GND'), `${p.name}: GND ortak değil`);
  }
});

test('tümler filtre: ivme titrer, jiroskop kayar, süzgeç ikisinden iyi; servo süzgeci izler', () => {
  const x = setup('Tümler filtre').run(15.5);
  x.hatasiz();
  const oku = (ad) => x.all(new RegExp(`RMS.*${ad}=([\\d.]+)`, 'g'));
  const [ivme, jiro, tumler] = ['ivme', 'jiro', 'tumler'].map(oku);
  assert.ok(ivme.length >= 3, x.out().slice(-3).join('\n'));
  yakin(ivme[0], CF.rmsAcc, 0.2, 'ivme gürültüsü');
  yakin(jiro[0], CF.rmsGyro(0, CF.T), 0.25, 'jiroskop hatası 0–5 s');
  yakin(jiro[1], CF.rmsGyro(CF.T, 2 * CF.T), 0.35, 'jiroskop hatası 5–10 s');
  for (const v of tumler) yakin(v, CF.rmsFilt, 0.3, 'süzgeç hatası');
  yakin(x.last('jiro:(-?[\\d.]+)') - x.last('gercek:(-?[\\d.]+)'), CF.eGyro(x.sim.time), 0.6, 'kayma = sapma · t');
  yakin(x.aci('Süzülmüş açı'), 90 + x.last('tumler:(-?[\\d.]+)'), 2.5, 'servo');
  // jiroskobun görmediği eğim değişimi: süzgeç τ hızıyla ivmeye yaklaşır
  x.set(x.find('mpu6050'), { tiltX: 40 });
  const hata = () => x.last('gercek:(-?[\\d.]+)') - x.last('tumler:(-?[\\d.]+)');
  const t = x.until(() => hata() > 35 , 0.3) + x.until(() => hata() < 40 * Math.exp(-1) - CF.eFilt(), 2);
  yakin(t, CF.tau(0.0102), 0.12, 'zaman sabiti');
});

test('motor mikseri: X tablosu, doymada fark korunur, gaz dipteyken motorlar durur', () => {
  const x = setup('Motor mikseri');
  const motorlar = () => [1, 2, 3, 4].map((i) => x.last(`M${i}:(\\d+)`));
  const ayarla = (p) => {
    for (const [l, k] of [['Gaz', 'gaz'], ['Yatış', 'yatis'], ['Yunuslama', 'yunus'], ['Sapma', 'sapma']]) x.set(l, { position: p[k] });
    x.run(0.45);
    return motorlar();
  };
  const ayni = (m, p) => MX.mix(p).m.forEach((v, i) => yakin(m[i], v, 1, `M${i + 1} (${JSON.stringify(p)})`));
  const orta = { gaz: 50, yatis: 50, yunus: 50, sapma: 50 };
  assert.deepEqual(ayarla(orta), [127, 127, 127, 127]);
  let m = ayarla(MX.pots); // sağa yat: sol motorlar (M3, M4) hızlanır
  ayni(m, MX.pots);
  assert.ok(m[2] === m[3] && m[0] === m[1] && m[2] > m[0]);
  assert.ok(x.mA('M3 arka sol') > 1.3 * x.mA('M2 arka sağ'), 'LED parlaklığı');
  m = ayarla({ ...orta, yunus: 80 }); // ileri: arka motorlar
  assert.ok(m[1] === m[2] && m[1] > m[0] && m[0] === m[3], `ileri ${m}`);
  m = ayarla({ ...orta, sapma: 80 }); // sağa dön: M1, M3
  assert.ok(m[0] === m[2] && m[0] > m[1] && m[1] === m[3], `sapma ${m}`);
  const doyma = () => x.sim.states.get(x.boards[0].id).pins.get(13).value;
  assert.equal(doyma(), 0);
  const tam = { gaz: 100, yatis: 100, yunus: 50, sapma: 50 };
  m = ayarla(tam);
  ayni(m, tam);
  assert.ok(Math.max(...m) <= 255 && m[2] - m[0] >= 2 * MX.etki - 2, `doymada fark korunur ${m}`);
  assert.equal(doyma(), 1, 'doyma LED’i');
  const dip = { gaz: 8, yatis: 100, yunus: 50, sapma: 50 };
  m = ayarla(dip);
  ayni(m, dip);
  assert.ok(Math.min(...m) >= MX.bosta - 1 && m[2] - m[0] >= 2 * MX.etki - 2, `airmode ${m}`);
  assert.deepEqual(ayarla({ ...tam, gaz: 0 }), [0, 0, 0, 0]);
  x.hatasiz();
});

test('RC kanalı: darbe genişliği ölçülür, kablo kopunca 0,5 s’de gaz kesilir, çubuk dibe inmeden açılmaz', () => {
  const x = setup('RC alıcı').run(0.8);
  assert.match(x.out().join('\n'), /Hazir/);
  for (const p of [35, 60, 85]) {
    x.set('Gaz çubuğu', { position: p }).run(0.6);
    yakin(x.last('us:(\\d+)'), RC.us(p), 35, `darbe (%${p})`);
    yakin(x.last('gaz:(\\d+)'), RC.gaz(RC.us(p)), 4, `gaz (%${p})`);
    assert.ok(x.on('Sinyal var') && x.mA('Motor gazı') > 1);
  }
  x.set('Sinyal kablosu', { closed: false });
  const t = x.until(() => x.mA('Motor gazı') < 0.01, 1);
  yakin(t, RC.kayip / 1000, 0.04, 'failsafe süresi');
  x.run(0.1);
  assert.ok(x.on('Failsafe') && !x.on('Sinyal var') && /FAILSAFE/.test(x.out().join('\n')));
  assert.ok(x.R(x.find('buzzer')).I > 0.001, 'buzzer öter');
  // kablo geri takıldı ama çubuk yukarıda: motor dönmez
  x.set('Sinyal kablosu', { closed: true }).run(1);
  assert.ok(x.on('Sinyal var') && x.mA('Motor gazı') < 0.01, 'çubuk yukarıdayken kilitli');
  x.set('Gaz çubuğu', { position: 0 }).run(0.7);
  x.set('Gaz çubuğu', { position: 50 }).run(0.6);
  assert.ok(x.mA('Motor gazı') > 1 && !x.on('Failsafe'), 'kilit açıldı');
  x.hatasiz();
});

test('eve dönüş oku: haversine ve kerteriz doğru, buton evi taşır, konum kesilince uyarır', () => {
  const x = setup('Eve dönüş').run(1.6);
  const ekran = () => x.R(x.lab('Ekran')).rows.map((r) => r.trim());
  yakin(x.last('uzaklik:([\\d.]+)'), RTH.uzak(RTH.gps), 0.5, 'uzaklık');
  yakin(x.last('kerteriz:([\\d.]+)'), RTH.kerteriz(RTH.gps), 0.2, 'kerteriz');
  yakin(x.last('bagil:(-?[\\d.]+)'), RTH.bagil(RTH.gps, RTH.pusula), 0.2, 'bağıl yön');
  yakin(x.aci('Ev oku'), 90 - RTH.bagil(RTH.gps, RTH.pusula), 1.5, 'ok');
  assert.match(ekran()[0], /^Ev 946 m KD$/);
  assert.match(ekran()[1], /^SOLA DON 54$/);
  // burnu eve çevir
  x.set('Pusula', { heading: Math.round(RTH.kerteriz(RTH.gps) - RTH.sapma) }).run(0.5);
  assert.equal(ekran()[1], 'DUZ GIT');
  yakin(x.aci('Ev oku'), 90, 2, 'ok önde');
  // bulunduğun yeri ev yap, sonra 0,001° kuzeye git (111 m)
  x.set('Evi kaydet', { pressed: true }).run(0.4);
  assert.equal(ekran()[1], 'EVDESIN');
  x.set('Evi kaydet', { pressed: false }).set('GPS', { lat: RTH.gps[0] + 0.001 }).run(1.4);
  yakin(x.last('uzaklik:([\\d.]+)'), 111.2, 0.5, 'yeni ev');
  yakin(x.last('kerteriz:([\\d.]+)'), 180, 0.2, 'ev güneyde');
  x.set('GPS', { fix: false }).run(3.8);
  assert.equal(ekran()[0], 'KONUM YOK');
  yakin(x.aci('Ev oku'), 90, 2, 'ok ortada');
  x.hatasiz();
});

test('burun yönü: 0/360 geçişinde kısa yol, sapma eklenir, tolerans içinde yeşil', () => {
  const x = setup('Pusula ile burun').run(0.5);
  yakin(x.last('ham:(-?\\d+)'), HDG.ham(HDG.pot, HDG.pusula), 1, 'ham fark');
  yakin(x.last('hata:(-?[\\d.]+)'), HDG.hata(HDG.pot, HDG.pusula), 0.2, 'sarılmış hata');
  assert.ok(x.on('Sağa dön') && !x.on('Sola dön') && !x.on('Yönde'), 'kuzeyin üstünden sağa');
  x.set('Pusula', { heading: 40 }).run(0.5);
  assert.ok(x.on('Sola dön') && !x.on('Sağa dön'), 'hedef solda');
  x.set('Pusula', { heading: Math.round(HDG.hedef(HDG.pot) - HDG.sapma) }).run(0.5);
  assert.ok(x.on('Yönde') && !x.on('Sağa dön') && !x.on('Sola dön'), 'yönde');
  // pusulanın iki yanındaki hedeflerde hata hiç 180’i geçmez
  for (const [p, h] of [[0, 180], [50, 0], [99, 5], [25, 300]]) {
    x.set('Hedef yön', { position: p }).set('Pusula', { heading: h }).run(0.45);
    const e = x.last('hata:(-?[\\d.]+)');
    yakin(e, HDG.hata(p, h), 0.5, `hata (%${p}, ${h}°)`);
    assert.ok(Math.abs(e) <= 180);
  }
  x.hatasiz();
});

test('irtifa kestirimi: gözlemci barometreden pürüzsüz, ivme integralinden kaymasız', () => {
  const x = setup('İrtifa kestirimi').run(0.05);
  x.until(() => x.on('Tırmanıyor'), 2);
  x.run(20.8);
  x.hatasiz();
  const oku = (ad) => x.all(new RegExp(`Hata.*${ad}=([\\d.]+)`, 'g'));
  const [baro, ivme, kest] = ['baro', 'ivme', 'kestirim'].map(oku);
  assert.ok(kest.length >= 2, x.out().slice(-3).join('\n'));
  for (const v of baro) yakin(v, ALT.rmsBaro, 0.04, 'barometre gürültüsü');
  for (const v of ivme) yakin(v, ALT.kayma(ALT.T), 0.6, 'ivme kayması');
  for (const v of kest) assert.ok(v < 0.7 * ALT.rmsBaro, `kestirim ${v}`);
  yakin(x.last('gercek:(-?[\\d.]+)'), ALT.hedef(ALT.pot), 0.4, 'hedef irtifa');
  yakin(x.aci('İrtifa göstergesi'), (ALT.hedef(ALT.pot) * 180) / ALT.hMax, 6, 'gösterge');
  assert.ok(!x.on('Tırmanıyor') && !x.on('Alçalıyor'), 'asılı');
  x.set('Hedef irtifa', { position: 10 });
  x.until(() => x.on('Alçalıyor'), 2);
  assert.ok(x.last('hiz:(-?[\\d.]+)') < 0);
});

test('nRF24 kumanda: arm kuralı, servo ve motor, telemetri, failsafe ve kendiliğinden dönmeme', () => {
  const x = setup('nRF24 kumanda').run(1.2);
  assert.ok(x.on('Bağlantı') && !x.on('Failsafe'), 'bağlandı');
  yakin(x.last('pil:([\\d.]+)'), RF.pil, 0.015, 'telemetri');
  // gaz yukarıdayken arm reddedilir
  x.set('Gaz', { position: 60 }).run(0.2).set('ARM', { closed: true }).run(0.3);
  assert.ok(x.mA('Motor gazı') < 0.01, 'gaz yukarıda: arm yok');
  x.set('ARM', { closed: false }).set('Gaz', { position: 0 }).run(0.2).set('ARM', { closed: true }).run(0.2);
  x.set('Gaz', { position: 60 }).set('Yön', { position: 80 }).run(0.7);
  assert.ok(x.mA('Motor gazı') > 3, 'silahlı');
  yakin(x.aci('Dümen'), RF.servo(80), 1.5, 'servo');
  assert.equal(x.last('silahli:(\\d)'), 1);
  assert.ok(x.last('baglanti:(\\d+)') >= 95, 'paket kaybı yok');
  // kumandanın gücü kesildi
  x.set(x.boards[0], { usb: false });
  const t = x.until(() => x.mA('Motor gazı') < 0.01, 1);
  yakin(t, RF.kayip / 1000, 0.06, 'failsafe süresi');
  x.run(0.3);
  assert.ok(x.on('Failsafe'));
  yakin(x.aci('Dümen'), 90, 1.5, 'servo ortada');
  x.set(x.boards[0], { usb: true }).run(1);
  assert.ok(!x.on('Failsafe') && x.mA('Motor gazı') < 0.01, 'arm anahtarı kapatılıp açılmadan motor dönmez');
  // pil düşünce bağlantı LED’i yanıp söner
  const degisim = () => {
    let n = 0;
    for (let i = 0, on = x.on('Bağlantı'); i < 60; i++) {
      x.run(1 / 60);
      if (x.on('Bağlantı') !== on) n++;
      on = x.on('Bağlantı');
    }
    return n;
  };
  assert.equal(degisim(), 0, 'pil yeterliyken sürekli yanar');
  x.set('Uçuş pili (1S)', { voltage: 3.3 }).run(0.6);
  assert.ok(degisim() >= 3, 'pil uyarısı');
  x.hatasiz();
});
