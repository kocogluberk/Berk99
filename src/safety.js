// Güvenlik modu: simülasyon sonucundan gerçek hayattaki tehlikeleri çıkarır.
// Her tehlike: { key, level: 'danger' | 'warn' | 'info', compId, title, risk (gerçekte ne olur), fix (nasıl önlenir) }
// Saf fonksiyon (test edilir); arayüz src/main.js'te.
import { getPart } from './parts/index.js';
import { overVolts } from './parts/boards.js';
import { pinLimit } from './mcu/boards.js';

const LEVEL_ORDER = { danger: 0, warn: 1, info: 2 };
const fmtV = (v) => `${Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10} V`.replace('.', ',');

/** Dokunulabilir gerilim sınırları (IEC: kuru ortamda ~50 V AC / ~120 V DC "çok düşük gerilim" sınırı) */
export const SAFE_AC = 50;
export const SAFE_DC = 60;

const COIL_TYPES = new Set(['solenoid', 'relay', 'motor', 'vibmotor', 'fan']);
const DIODE_TYPES = new Set(['diode', 'schottky', 'zener']);

/**
 * @param circuit Circuit
 * @param sim Simulation (result, states, netOfTerm)
 * @returns tehlike listesi (en ciddi başta)
 */
export function analyzeSafety(circuit, sim) {
  const res = sim?.result;
  const out = [];
  if (!circuit || !res) return out;
  const add = (h) => {
    if (!out.some((o) => o.key === h.key)) out.push(h);
  };
  const rep = (c) => res.comp.get(c.id) || { V: 0, I: 0, P: 0 };

  for (const c of circuit.components) {
    const def = getPart(c.type);
    const r = rep(c);
    const p = c.props || {};

    // --- tehlikeli gerilim kaynakları
    if (c.type === 'acsource' && Number(p.vrms) >= SAFE_AC) {
      add({
        key: `mains:${c.id}`,
        level: 'danger',
        compId: c.id,
        title: `${c.label}: şebeke gerilimi (${fmtV(p.vrms)} AC)`,
        risk: 'Gerçekte bu gerilim öldürücüdür: vücuttan geçen 30 mA kalp ritmini bozabilir. Çıplak uçlara, breadboard’a ya da ıslak ele asla.',
        fix: 'Deneylerde 6–24 V trafo ya da adaptör kullan. Şebekeye bağlı işleri yetkili kişiler yapar; kaçak akım rölesi olan prizde çalışılır, uçlar yalıtılmış klemensle bağlanır.',
      });
    }
    if ((c.type === 'dcsupply' || c.type === 'battery') && Number(p.voltage) >= SAFE_DC) {
      add({
        key: `hv:${c.id}`,
        level: 'danger',
        compId: c.id,
        title: `${c.label}: yüksek DC gerilim (${fmtV(p.voltage)})`,
        risk: '60 V üzerindeki doğru gerilim de çarpar; kas kasılması yüzünden elini çekemeyebilirsin.',
        fix: 'Yüksek gerilimli devrede tek elle çalış, gücü kesmeden dokunma, yalıtımlı ölçü uçları kullan.',
      });
    }

    // --- kondansatörler
    if (c.type === 'electrolytic' || c.type === 'supercap' || c.type === 'capacitor') {
      const polar = c.type !== 'capacitor';
      if (polar && r.V < -0.5) {
        add({
          key: `cap-rev:${c.id}`,
          level: 'danger',
          compId: c.id,
          title: `${c.label}: ters takılmış ${c.type === 'supercap' ? 'süperkapasitör' : 'elektrolitik kondansatör'}`,
          risk: 'Ters gerilimde içi ısınır, gaz yapar, şişer ve patlayabilir; içindeki elektrolit yakıcıdır.',
          fix: 'Uzun bacak (+) yüksek gerilime, kısa bacak / gövdedeki şerit (−) GND’ye bağlanır. Takmadan önce gövdedeki “−” işaretine bak.',
        });
      }
      const rated = Number(p.ratedVoltage);
      if (rated && Math.abs(r.V) > rated * 1.02) {
        add({
          key: `cap-ov:${c.id}`,
          level: 'danger',
          compId: c.id,
          title: `${c.label}: anma geriliminin üstünde (${fmtV(Math.abs(r.V))} > ${fmtV(rated)})`,
          risk: 'Kondansatör delinir; elektrolitikler patlayıp sıcak elektrolit püskürtebilir.',
          fix: `Gerilim değeri devredeki en yüksek gerilimin en az 1,5 katı olan kondansatör seç (burada ≥ ${fmtV(Math.abs(r.V) * 1.5)}).`,
        });
      }
      if (Math.abs(r.V) >= SAFE_AC) {
        add({
          key: `cap-charged:${c.id}`,
          level: 'danger',
          compId: c.id,
          title: `${c.label}: yüksek gerilimle dolu (${fmtV(Math.abs(r.V))})`,
          risk: 'Güç kesilse bile kondansatör yükünü tutar ve dokununca çarpar.',
          fix: 'Dokunmadan önce uygun bir direnç üzerinden boşalt ve ölçü aletiyle 0 V olduğunu doğrula.',
        });
      }
    }

    // --- LED aşırı akım (ya da aşırı akımdan yanmış LED)
    const isLed = c.type === 'led' || c.type === 'rgbled' || c.type === 'irled';
    if (isLed && (p.burned || Math.abs(r.I) > 0.03)) {
      add({
        key: `led:${c.id}`,
        level: 'warn',
        compId: c.id,
        title: p.burned ? `${c.label}: LED aşırı akımdan yandı` : `${c.label}: LED’den ${Math.round(Math.abs(r.I) * 1000)} mA geçiyor`,
        risk: 'Standart LED 20 mA içindir; fazlasında saniyeler içinde yanar, nadiren çatlayıp parça sıçratabilir.',
        fix: 'LED’e seri direnç koy: R = (kaynak gerilimi − 2 V) / 0,015 A. Örneğin 5 V için 220 Ω.',
      });
    }

    // --- ısınma
    const heat = r.heat || 0;
    if (heat > 1 && !p.burned) {
      add({
        key: `heat:${c.id}`,
        level: heat > 1.5 ? 'danger' : 'warn',
        compId: c.id,
        title: `${c.label}: ${heat > 1.5 ? 'çok ısındı, duman' : 'anma gücünün üstünde ısınıyor'} (${(r.P || 0).toFixed(2).replace('.', ',')} W)`,
        risk: 'Gerçekte parçaya dokunursan parmağını yakar; direnç kararır, yanık kokusu çıkar, breadboard’un plastiği eriyebilir.',
        fix: 'Daha yüksek güçlü (W) parça seç ya da akımı azalt (daha büyük direnç, daha düşük gerilim).',
      });
    }
    if ((p.burned && !isLed) || (p.blown && c.type !== 'fuse')) {
      add({
        key: `burned:${c.id}`,
        level: 'info',
        compId: c.id,
        title: `${c.label} ${p.blown ? 'patladı' : 'yandı'}`,
        risk: 'Gerçekte duman ve keskin bir koku olur; parça hâlâ sıcaktır.',
        fix: 'Gücü kes, parçanın soğumasını bekle, neden yandığını bul (akım/gerilim), sonra yenisiyle değiştir.',
      });
    }
    if (c.type === 'fuse' && p.blown) {
      add({
        key: `fuse:${c.id}`,
        level: 'info',
        compId: c.id,
        title: `${c.label}: sigorta attı — görevini yaptı`,
        risk: 'Sigorta olmasaydı aşırı akım kabloları ve kaynağı ısıtacaktı.',
        fix: 'Önce aşırı akımın nedenini (kısa devre, fazla yük) gider, sonra aynı değerde sigorta tak. Daha büyük sigorta takma.',
      });
    }

    // --- Li-ion pil
    if (c.type === 'battery' && (p.model === 'liion' || p.rechargeable)) {
      const I = Math.abs(r.output ?? r.I ?? 0);
      add({
        key: `liion:${c.id}`,
        level: I > 2 ? 'danger' : 'info',
        compId: c.id,
        title: I > 2 ? `${c.label}: Li-ion pilden ${I.toFixed(1).replace('.', ',')} A çekiliyor` : `${c.label}: Li-ion pil`,
        risk: 'Li-ion piller kısa devre, aşırı şarj ya da delinmede ısınıp alev alabilir; bu yangın suyla kolay sönmez.',
        fix: 'Korumalı pil ya da koruma devreli şarj modülü (TP4056 + DW01) kullan, kısa devre yapma, şişmiş pili kullanma, şarj ederken başında ol.',
      });
    }

    // --- bobin geri EMK (endüktif yük, paralel diyot yok)
    if (COIL_TYPES.has(c.type) && Math.abs(r.I) > 0.01 && sim.netOfTerm) {
      const a = sim.netOfTerm(c, 0);
      const b = sim.netOfTerm(c, 1);
      const hasFlyback = circuit.components.some((d) => {
        if (!DIODE_TYPES.has(d.type)) return false;
        const x = sim.netOfTerm(d, 0);
        const y = sim.netOfTerm(d, 1);
        return (x === a && y === b) || (x === b && y === a);
      });
      const driven = circuit.components.some((d) => /npn|pnp|nmos|pmos|tip120/.test(d.type));
      if (!hasFlyback && (driven || c.type === 'solenoid' || c.type === 'relay')) {
        add({
          key: `flyback:${c.id}`,
          level: 'warn',
          compId: c.id,
          title: `${c.label}: bobine ters paralel diyot yok`,
          risk: 'Bobin kapatıldığı an yüzlerce voltluk bir sıçrama yapar; transistörü, Arduino pinini ya da anahtarı bozabilir.',
          fix: 'Bobinin uçlarına ters yönde bir diyot (1N4007) bağla: katot (+) besleme tarafına, anot transistör tarafına.',
        });
      }
    }

    // --- 3,3 V'luk kartın pininde aşırı gerilim (5 V'luk sinyal); darbeli sinyalde tepe değer
    const over = def.board ? overVolts(c, sim) : [];
    if (over.length) {
      const top = Math.max(...over.map((p) => p.v));
      const names = over.slice(0, 4).map((p) => p.name).join(', ') + (over.length > 4 ? ` +${over.length - 4}` : '');
      add({
        key: `level:${c.id}`,
        level: 'warn',
        compId: c.id,
        title: `${c.label} ${names}: pinde ${fmtV(top)} ölçüldü, en çok ${fmtV(pinLimit(def.spec))} olmalı`,
        risk: 'Bu kartın giriş çıkış pinleri 3,3 V’tur. Fazla gerilim pinin koruma diyotlarından akım geçirir; pin, çoğu zaman da işlemci kalıcı olarak bozulur.',
        fix: 'Araya gerilim bölücü koy: sinyal → 1 kΩ → pin, pin → 2 kΩ → GND (5 V, 3,3 V’a iner). I2C gibi çift yönlü hatlarda lojik seviye dönüştürücü kullan ya da modülü 3,3 V’tan besle.',
      });
    }

    // --- kısa devre (kaynak)
    if (res.shortCircuit && def.source && !out.some((o) => o.key.startsWith('short'))) {
      const isBattery = c.type === 'battery';
      add({
        key: `short:${c.id}`,
        level: 'danger',
        compId: c.id,
        title: `${c.label}: kısa devre`,
        risk: isBattery ? 'Pil saniyeler içinde ısınır; kablolar eriyebilir, Li-ion pillerde yangın ve patlama riski vardır.' : 'Kaynak aşırı akım verir; kablolar ve breadboard yolları ısınıp eriyebilir.',
        fix: 'Kaynağın iki ucunu asla doğrudan birleştirme; her zaman bir yük ya da direnç üzerinden bağla. Devreye sigorta koy, kurarken gücü kapalı tut.',
      });
    }
  }

  // --- parça uyarıları (kart pini, 3,3 V modül vb.)
  for (const w of res.compWarnings || []) {
    const comp = circuit.getComponent?.(w.id) || circuit.components.find((c) => c.id === w.id);
    if (!comp) continue;
    if (/pin .* mA/.test(w.msg)) {
      add({
        key: `pin:${w.id}`,
        level: 'warn',
        compId: w.id,
        title: w.msg.split(' — ')[0],
        risk: 'Mikrodenetleyici pini aşırı akımda kalıcı olarak bozulur; bazen tüm çip ısınır.',
        fix: 'Pin başına 20 mA hedefle (40 mA mutlak sınır). Motor, röle, LED şerit gibi yükleri transistör / MOSFET / sürücü modülüyle sür.',
      });
    } else if (/3,3 V|5 V zarar/.test(w.msg)) {
      add({
        key: `vcc:${w.id}`,
        level: 'warn',
        compId: w.id,
        title: w.msg,
        risk: 'Fazla gerilim modülün çipini kalıcı olarak bozar.',
        fix: 'Modülü 3,3 V çıkışına bağla; sinyal hatlarında gerekirse seviye dönüştürücü kullan.',
      });
    }
  }

  return out.sort((x, y) => LEVEL_ORDER[x.level] - LEVEL_ORDER[y.level]);
}

/** Parça başına en ciddi seviye (sahnedeki rozetler için) */
export function hazardLevels(hazards) {
  const m = new Map();
  for (const h of hazards) {
    if (!h.compId) continue;
    const cur = m.get(h.compId);
    if (!cur || LEVEL_ORDER[h.level] < LEVEL_ORDER[cur]) m.set(h.compId, h.level);
  }
  return m;
}
