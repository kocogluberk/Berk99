// Föy partisi prj-e, görev pistleri (src/presets-robot2.js): "Simülasyon" sütunundaki her sayı pistte yeniden ölçülür.
// Her proje bir kez koşar; bütün satırlar o koşunun kaydından okunur. Öbür robot ve drone föyleri: labs-prj-e.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROBOT2_PROJECTS } from '../src/presets-robot2.js';
import { labNumber } from '../src/labs/num.js';
import LABS from '../src/labs/prj-e.js';
import { runRobot } from './robot-kit.js';

const ort = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const ortanca = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1];
const DEG = 180 / Math.PI;

/** Projeyi pistinde çalıştır ve kaydet. iz: her karede { t, x, z, th, v, VL, VR, on, fan }; ser: [an, satır] */
function kos(name, sn, { until, kod = [] } = {}) {
  const p = ROBOT2_PROJECTS.find((q) => q.name === name);
  const c = p.build();
  const parca = (type) => c.components.filter((k) => k.type === type);
  const [uno] = parca('uno');
  for (const [a, b] of kod) {
    assert.ok(uno.props.code.includes(a), `${name}: kodda yok: ${a}`);
    uno.props.code = uno.props.code.replace(a, b);
  }
  const [fan] = parca('fan');
  const [renk] = parca('tcs34725');
  const iz = [];
  const ser = [];
  const panel = [];
  let n = 0;
  const kaydet = (x) => {
    const R = x.w.robot;
    const [VL, VR] = x.w.lastV || [0, 0];
    const t = x.w.stats.time;
    iz.push({ t, x: R.x, z: R.z, th: R.th, v: R.v, VL, VR, on: x.map.sonars.length ? x.w.sonar(0) : null, fan: fan ? x.sim.result?.comp.get(fan.id)?.V : null });
    if (renk?.rgb) panel.push([t, renk.rgb]);
    const s = x.serial(); // seri ekran 400 satırla sınırlı: dolunca yeni satır sayılmaz
    if (s.length < 400) while (n < s.length) ser.push([t, s[n++]]);
  };
  const x = runRobot(c, p.robot.track, sn, { each: kaydet, ...(until && { until }) });
  kaydet(x);
  const st = x.w.stats;
  return {
    x, st, iz, ser, panel, parca,
    ara: (a, b) => iz.filter((r) => r.t >= a && r.t <= b),
    seri: (a = 0, b = 1e9) => ser.filter(([t]) => t >= a && t <= b).map(([, s]) => s),
    /** satırın yazıldığı an (`sonra` anından sonraki ilk eşleşme) */
    an: (re, sonra = -1) => {
      const s = ser.find(([t, q]) => t > sonra && re.test(q));
      assert.ok(s, `${name}: seri ekranda yok: ${re}`);
      return s[0];
    },
    anda: (t) => iz.find((r) => r.t >= t),
    tepe: Math.max(...iz.map((r) => r.v)),
    yol: st.distance / 100,
  };
}
const yazdi = (re) => (x) => re.test(x.serial().at(-1) || '');
const durdu = (x) => x.w.stats.still > 0.2;
/** Sert ivmeli koşu: görev tamamlanmamalı; robotun başlangıçtan uzaklığı (cm) */
const ivmeli = (k) => {
  assert.ok(!k.x.w.done(), 'IVME = 200 ile görev tamamlanmamalı');
  return k.x.w.robot.x - k.x.w.track.start.x;
};

/** Adanın üst ve sol duvarı boyunca (köşelerden uzakta) sağ sonarın duvara uzaklığı (cm) */
const duz = (k) => k.iz.flatMap(({ x, z }) => (z < -45 && x > -40 && x < 50 ? [-46 - z] : x < -65 && z > -20 && z < 30 ? [-66 - x] : []));

// sn: en uzun koşu · until: ne zaman bitsin (yoksa görev tamamlanınca) · yarim: görev bitmeden kesilir · olc: satır → ölçülen
const M = {
  'Düz gitme: iki motoru enkoderle eşitle': {
    sn: 9,
    until: durdu,
    olc: (k, name) => ({
      'Yerleşmiş hız': ort(k.ara(3, 6).map((r) => r.v)),
      'Düzeltme (seri ekrandaki ikinci sayı)': ortanca(k.seri(3, 6).map((s) => +s.split(',')[1])),
      'Sol motor gerilimi': ort(k.ara(3, 6).map((r) => r.VL)),
      'Sağ motor gerilimi': ort(k.ara(3, 6).map((r) => r.VR)),
      'Kalıcı sayım farkı (KI = 0)': ortanca(kos(name, 4, { kod: [['KI = 1.2', 'KI = 0']] }).seri(2, 4).map((s) => +s.split(',')[0])),
    }),
  },
  'Yamuk hız profili: 200 cm’de tam dur': {
    sn: 8,
    olc: (k, name) => ({
      'Sabit bölümde hız': ort(k.ara(2.6, 4.6).map((r) => r.v)),
      'Plan − ölçülen yol (sabit bölüm)': ort(k.seri(2, 4.7).map((s) => s.split(',')).map(([plan, olculen]) => plan - olculen)),
      'Durma anı': k.st.time - k.st.still,
      'Durduğu yer (bilgi satırında Mesafe)': k.x.w.robot.x - k.x.w.track.start.x,
      'Sol enkoder sayısı': Math.floor(k.parca('wheelenc')[0].encEdges / 2),
      'IVME = 200 iken durduğu yer': ivmeli(kos(name, 9, { until: durdu, kod: [['IVME = 45', 'IVME = 200']] })),
    }),
  },
  'Kalemli robot: komut listesiyle ev çiz': {
    sn: 45,
    olc: (k) => ({
      'Çizgi boyunca en yüksek hız': k.tepe,
      'Birinci çizginin boyu': k.iz[0].z - k.anda(k.an(/Çizgi 1\//)).z,
      'Alınan toplam yol': k.yol,
      'Çizilen oran': k.st.drawn * 100,
    }),
  },
  'Masa kenarı robotu: düşmeden temizle': {
    sn: 5,
    until: yazdi(/kenar/),
    yarim: true,
    olc: (k) => ({
      'Düz gidişte hız': k.tepe,
      'Düz gidişte motor gerilimi': ort(k.ara(1.6, 2.2).map((r) => r.VL)),
      'İlk kenarın görüldüğü an': k.an(/kenar/),
    }),
  },
  'Trafik ışığına uyan robot': {
    sn: 60,
    olc: (k) => {
      const dur = k.an(/DUR/);
      const [, [r, g, b]] = k.panel.find(([t]) => t > dur + 3);
      return {
        'Düz yolda hız': k.tepe,
        'İki turda alınan yol': k.yol,
        'R payı (kırmızı panel)': Math.floor((r * 100) / (r + g + b)),
        'Yeşil yanınca yola çıkma anı': k.an(/GEC/),
      };
    },
  },
  'Duvar izleyen robot: PD ile 20 cm': {
    sn: 30,
    olc: (k) => ({
      'İlk sağ sonar okuması': +k.seri()[0],
      'En yüksek hız': k.tepe,
      'Alınan yol': k.yol,
      'Turu bitirme süresi': k.st.time,
      'Düz duvarda en küçük uzaklık': Math.min(...duz(k)),
      'Düz duvarda en büyük uzaklık': Math.max(...duz(k)),
    }),
  },
  'Depo robotu: istasyon say ve sipariş taşı': {
    sn: 40,
    olc: (k) => ({
      'Düz yolda hız': k.tepe,
      'İstasyon 1 ile 2 arası süre': k.an(/Istasyon 2/) - k.an(/Istasyon 1/),
      'Birinci tur süresi': k.st.lapTimes[0],
      'Görev süresi': k.st.time,
    }),
  },
  'Izgarada koordinata giden robot': {
    sn: 45,
    olc: (k) => ({
      'Düz yolda hız': k.tepe,
      'Geçilen kavşak ((0,0)’dan sonra)': k.seri().filter((s) => s.startsWith('(')).length - 1,
      'Alınan yol': k.yol,
      'İki kavşak arası süre': (k.an(/^\(3,0/) - k.an(/^\(0,0/)) / 3,
    }),
  },
  'Ringi boşaltan robot: kutuları it': {
    sn: 50,
    olc: (k) => {
      const ilk = k.an(/Kutu/);
      const arama = k.iz.slice(1).map((r, i) => ((r.th - k.iz[i].th) * DEG) / (r.t - k.iz[i].t)).filter((w) => w < 400); // açı ±180°’de atlar
      return {
        'İlk kutunun ölçülen uzaklığı': +/\d+/.exec(k.seri()[0])[0],
        'Arama dönüş hızı': Math.max(...arama),
        'Geri çekilirken hız': -Math.min(...k.iz.map((r) => r.v)),
        'Kutuyu iterken hız': ort(k.ara(ilk + 1.1, ilk + 1.35).map((r) => r.v)), // kutuya değdi, çizgiyi henüz görmedi
        'Altı kutuyu çıkarma süresi': k.st.time,
      };
    },
  },
  'İtfaiye robotu: mumu bul ve söndür': {
    sn: 60,
    olc: (k) => {
      const t = k.an(/SONDUR/);
      assert.equal(k.st.collisions, 0, 'robot muma ya da duvara çarptı');
      return {
        'Ararken düz gidiş hızı': k.tepe,
        'Aleve yaklaşırken hız': k.ara(0, t - 0.05).at(-1).v,
        'Dururken ön sonar (ilk mum)': k.anda(t + 0.4).on,
        'SONDUR ile “Sönen mum” arası': k.an(/Sönen mum: 1/) - t,
        'Fan gerilimi': k.anda(t + 0.4).fan,
        'Üç mumun toplam süresi': k.st.time,
      };
    },
  },
  'Saf takip: çizgisiz rotayı izle': {
    sn: 20,
    until: durdu,
    olc: (k) => ({
      'En yüksek hız': k.tepe,
      'Alınan yol': k.yol,
      'Varış süresi': k.st.goalTime,
      'Ortalama sapma': k.st.pathErr,
      'En büyük sapma': k.st.pathMax,
    }),
  },
  'Kendi kendine PID ayarı (twiddle)': {
    sn: 60,
    until: (x) => x.serial().length >= 4,
    olc: (k) => {
      const d = k.seri().map((s) => [...s.matchAll(/=([\d.]+)/g)].map((m) => +m[1])); // [KP, KD, hata]
      return {
        'Birinci denemenin hatası (KP 18, KD 0)': d[0][2],
        'İkinci denemenin hatası (KP 38, KD 0)': d[1][2],
        'Üçüncü denemenin hatası (KP 38, KD 200)': d[2][2],
        'Dördüncü denemedeki KP': d[3][0],
        'İkinci turun süresi': k.st.lapTimes[1],
        'İlk turun hatası': k.st.lapRms[0],
        'İkinci turun hatası': k.st.lapRms[1],
      };
    },
  },
  'Mikro fare: taşma algoritmasıyla labirent': {
    sn: 80,
    until: yazdi(/Hizli tur/),
    olc: (k) => ({
      'Keşif yolu': +/\d+/.exec(k.seri().find((s) => s.startsWith('Kesif')))[0],
      'Hızlı turun yolu': +/\d+/.exec(k.seri().find((s) => s.startsWith('Hizli')))[0],
      'Keşifte en yüksek hız': Math.max(...k.ara(0, k.st.run1).map((r) => r.v)),
      'Hızlı turda en yüksek hız': Math.max(...k.ara(k.st.run1 + 1, 1e9).map((r) => r.v)),
      'Keşif süresi': k.st.run1,
      'Hızlı tur süresi': k.st.run2,
    }),
  },
  'Final: teslimat robotu (durum makinesi)': {
    sn: 90,
    olc: (k) => {
      const yaya = k.an(/YAYA/);
      return {
        'Düz yolda hız': k.tepe,
        'Durakta bekleme': k.an(/SUR/) - k.an(/ISTASYON/),
        'Yaya önünde ön sonar': k.anda(yaya + 1).on,
        'Yaya çekilince yola çıkma anı': k.an(/SUR/, yaya),
        'Işıkta yola çıkma anı (birinci tur)': k.an(/SUR/, k.an(/ISIK/)),
        'Işıkta yola çıkma anı (ikinci tur)': k.an(/SUR/, k.an(/ISIK/, yaya)),
      };
    },
  },
};

test('prj-e görev pistleri: her projenin föyü ve ölçümü var', () => {
  const adlar = ROBOT2_PROJECTS.map((p) => p.name).sort();
  assert.deepEqual(Object.keys(M).sort(), adlar);
  for (const ad of adlar) assert.ok(LABS[ad], `föy yok: ${ad}`);
});

for (const [name, m] of Object.entries(M)) {
  test(`föy ölçümleri: ${name}`, () => {
    const k = kos(name, m.sn, m);
    if (!m.yarim) assert.ok(k.x.w.done(), `görev tamamlanmadı: ${JSON.stringify(k.st)}`);
    const olculen = m.olc(k, name);
    const rows = new Map(LABS[name].expected.slice(1).map((r) => [r[0], r[2]]));
    for (const [r, cell] of rows) if (labNumber(cell)) assert.ok(r in olculen, `sayısal satır ölçülmüyor: ${r}`);
    assert.ok(Object.keys(olculen).length >= 3, 'en az üç ölçüm');
    for (const [r, got] of Object.entries(olculen)) {
      assert.ok(rows.has(r), `föyde yok: ${r}`);
      const want = labNumber(rows.get(r));
      assert.ok(want, `sayı okunamadı: ${r}: ${rows.get(r)}`);
      assert.ok(Math.abs(got - want.v) <= 0.03 * Math.abs(want.v), `${r}: föyde ${rows.get(r)}, ölçülen ${got}`);
    }
  });
}
