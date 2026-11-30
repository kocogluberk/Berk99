// Dersler (öğretici mod): adım adım görevler, devre durumu kontrol edilerek işaretlenir.
const comps = (ctx, type) => ctx.circuit.components.filter((c) => c.type === type);
const rep = (ctx, c) => ctx.sim.result?.comp.get(c.id);
const BOARD_TYPES = ['uno', 'nano', 'esp32', 'rpi4', 'pico'];
const boards = (ctx) => ctx.circuit.components.filter((c) => BOARD_TYPES.includes(c.type));
const serialOf = (ctx) => boards(ctx).flatMap((b) => ctx.sim.states.get(b.id)?.serial || []);
const serialHas = (ctx, s) => serialOf(ctx).some((l) => String(l).includes(s));
const serialLast = (ctx) => {
  const b = boards(ctx)[0];
  return b ? ctx.sim.states.get(b.id)?.serial?.at(-1) : undefined;
};

export const LESSONS = [
  {
    id: 'ohm',
    title: '1. Ohm yasası',
    intro: 'Gerilim (V), akım (I) ve direnç (R) arasındaki ilişkiyi keşfet: V = I · R.',
    steps: [
      { text: 'Malzemeler’den bir **pil** ekle.', hint: 'Kaynaklar bölümünde “Pil”.', check: (x) => comps(x, 'battery').length > 0 },
      { text: 'Bir **direnç** ekle.', hint: 'Pasif bölümünde “Direnç”.', check: (x) => comps(x, 'resistor').length > 0 },
      {
        text: '**Kablo** aracıyla pilin + ucunu direncin bir ucuna, diğer ucunu pilin − ucuna bağla. Akım akmalı.',
        hint: 'Araç çubuğunda “Kablo”, sonra iki metal uca sırayla tıkla.',
        check: (x) => comps(x, 'resistor').some((r) => Math.abs(rep(x, r)?.I || 0) > 1e-4),
      },
      {
        text: 'Direnci seç ve değerini **1 kΩ** yap. Akımın V / R kadar olduğunu gör.',
        hint: 'Sağ paneldeki “Direnç” kutusuna 1000 yaz.',
        check: (x) => comps(x, 'resistor').some((r) => r.props.resistance === 1000 && Math.abs(rep(x, r)?.I || 0) > 1e-4),
      },
      {
        text: 'Pilin gerilimini **iki katına** çıkar: akım da iki katına çıkar mı?',
        hint: 'Pili seç, “Gerilim” değerini değiştir (ör. 9 → 18 V).',
        check: (x) => comps(x, 'battery').some((b) => b.props.voltage >= 15) && comps(x, 'resistor').some((r) => Math.abs(rep(x, r)?.I || 0) > 0.012),
      },
    ],
  },
  {
    id: 'series',
    title: '2. Seri ve paralel',
    intro: 'Seri bağlı dirençlerden aynı akım geçer; paralel bağlı dirençlerin gerilimi aynıdır.',
    steps: [
      { text: 'İki **direnç** ve bir **pil** ekle.', check: (x) => comps(x, 'resistor').length >= 2 && comps(x, 'battery').length > 0 },
      {
        text: 'İki direnci **seri** bağla: ikisinden de aynı akım geçsin.',
        hint: 'Pil + → R1 → R2 → pil −.',
        check: (x) => {
          const rs = comps(x, 'resistor').map((r) => Math.abs(rep(x, r)?.I || 0));
          return rs.some((a, i) => a > 1e-4 && rs.some((b, j) => j !== i && Math.abs(a - b) < 1e-6));
        },
      },
      {
        text: 'Şimdi iki farklı değerli direnci **paralel** bağla: uçlarındaki gerilim eşit, akımları farklı olsun.',
        hint: 'Her iki direncin uçlarını da pilin + ve − uçlarına bağla. Değerleri farklı seç (ör. 100 Ω ve 220 Ω).',
        check: (x) => {
          const rs = comps(x, 'resistor').map((r) => rep(x, r)).filter((r) => r && Math.abs(r.I) > 1e-4);
          return rs.some((a, i) => rs.some((b, j) => j !== i && Math.abs(Math.abs(a.V) - Math.abs(b.V)) < 1e-3 && Math.abs(Math.abs(a.I) - Math.abs(b.I)) > 1e-4));
        },
      },
    ],
  },
  {
    id: 'led',
    title: '3. LED ve direnç',
    intro: 'LED’ler akımı sınırlayan bir direnç olmadan yanar (bozulur). Doğru direnci hesapla: R = (V − Vf) / I.',
    steps: [
      { text: 'Bir **breadboard**, bir **pil** ve bir **LED** ekle.', check: (x) => comps(x, 'led').length > 0 && comps(x, 'battery').length > 0 && comps(x, 'breadboard').length > 0 },
      { text: 'LED’e **seri direnç** ekle ve devreyi kur.', hint: '9 V pil ve kırmızı LED için 470 Ω iyi bir seçim.', check: (x) => comps(x, 'resistor').length > 0 },
      {
        text: 'LED **10–20 mA** arası akımla parlak yansın (yanmadan!).',
        hint: 'LED yandıysa seçip “LED’i değiştir”e bas ve direnci büyüt.',
        check: (x) => comps(x, 'led').some((l) => !l.props.burned && (rep(x, l)?.I || 0) >= 0.01 && (rep(x, l)?.I || 0) <= 0.02),
      },
    ],
  },
  {
    id: 'cap',
    title: '4. Kondansatör şarjı',
    intro: 'Kondansatör direnç üzerinden yavaş dolar. Zaman sabiti τ = R · C kadar sürede gerilimin %63’üne ulaşır.',
    steps: [
      {
        text: 'Pil, direnç (ör. 1 kΩ) ve **elektrolitik kondansatör** (ör. 1000 µF) ekle; seri bağla (+ ucu pilin + tarafına).',
        check: (x) => comps(x, 'electrolytic').length > 0 && comps(x, 'resistor').length > 0,
      },
      {
        text: 'Kondansatörün **3 V**’un üzerine dolduğunu gör.',
        hint: 'τ = 1 kΩ × 1000 µF = 1 saniye. Simülasyon çalışıyor olmalı (▶).',
        check: (x) => comps(x, 'electrolytic').some((c) => !c.props.blown && (rep(x, c)?.V || 0) > 3),
      },
      {
        text: 'Bir **osiloskop** ekle: CH1’i kondansatörün + ucuna, GND’yi − ucuna bağla ve şarj eğrisini izle. ⟲ ile sıfırlayıp tekrar dene.',
        check: (x) => comps(x, 'scope').some((s) => (x.sim.states.get(s.id)?.buf || []).some((b) => b[1] != null && b[1] > 0.5)),
      },
    ],
  },
  {
    id: 'blink',
    title: '5. Arduino ile LED yakıp söndürme',
    intro: 'Mikrodenetleyici kodla pinlerini açıp kapatır. Klasik ilk program: Blink.',
    steps: [
      { text: 'Bir **Arduino Uno** ve breadboard ekle.', check: (x) => comps(x, 'uno').length > 0 },
      {
        text: 'Pin **13** → 220 Ω → LED (uzun bacak) → LED kısa bacak → **GND** devresini kur.',
        hint: 'Kartın pinine tıklayıp breadboard deliğine kablo çek. LED’in iki bacağı farklı sütunlarda olmalı.',
        check: (x) => comps(x, 'led').some((l) => (rep(x, l)?.I || 0) > 0.005),
        sticky: true,
      },
      {
        text: 'Kartı seç → **Kodu düzenle** → `delay(500)` değerlerini `delay(100)` yap ve yükle: LED hızlı yanıp sönsün.',
        check: (x) => comps(x, 'uno').some((u) => /delay\(\s*100\s*\)/.test(u.props.code) && !x.sim.states.get(u.id)?.error),
      },
    ],
  },
  {
    id: 'logic',
    title: '6. Mantık kapıları',
    intro: 'AND kapısı yalnızca iki girişi de 1 (HIGH) iken 1 verir. 74HC08 içinde 4 adet AND kapısı vardır.',
    steps: [
      { text: 'Breadboard’a bir **74HC08 (AND)** entegresi tak (ortadaki boşluğun iki yanına).', check: (x) => comps(x, 'hc08').length > 0 },
      {
        text: 'Entegreyi besle: pin 14 (VCC) → 5 V, pin 7 (GND) → GND.',
        hint: '5 V için 4×AA pil yuvası veya ayarlı güç kaynağı kullanabilirsin.',
        check: (x) => comps(x, 'hc08').some((u) => (x.sim.states.get(u.id)?.vcc || 0) >= 4),
      },
      {
        text: '1A ve 1B girişlerine **iki buton** (diğer uçları 5 V’a) ve her girişe 10 kΩ ile GND’ye çekme direnci bağla; 1Y çıkışına LED + direnç bağla.',
        check: (x) => comps(x, 'button').length >= 2 && comps(x, 'led').length > 0,
      },
      {
        text: 'İki butona birlikte basınca (ya da girişleri 5 V’a bağlayınca) LED yansın.',
        check: (x) => comps(x, 'hc08').some((u) => x.sim.states.get(u.id)?.out?.[0] === 1) && comps(x, 'led').some((l) => (rep(x, l)?.I || 0) > 0.002),
      },
    ],
  },
  {
    id: 'serial',
    title: '7. Seri port ile konuşma',
    intro: 'Bilgisayar ile kart seri port üzerinden metin alıp verir. Kart Serial.available() ile gelen veri olup olmadığına bakar, Serial.readStringUntil() ile satırı okur.',
    steps: [
      {
        text: 'Projeler › Modüller 2 › **Seri porttan komut** projesini aç.',
        check: (x) => boards(x).some((b) => /Serial\.available/.test(b.props.code)),
        sticky: true,
      },
      {
        text: 'Kartı seç; sağdaki Seri port kutusuna `ac` yaz ve **Gönder**: LED yansın.',
        hint: 'Satır sonu “Yeni satır” olmalı; kod satırı \\n karakterine kadar okur.',
        check: (x) => serialHas(x, 'LED acildi'),
      },
      {
        text: '`parlak 40` gönder: LED PWM ile kısılsın.',
        check: (x) => serialHas(x, 'Parlaklik: 40'),
      },
      {
        text: 'Kodu düzenle ve yeni bir komut ekle (ör. `yanson` ile LED’i 5 kez yakıp söndür). Kod hatasız çalışsın.',
        check: (x) => boards(x).some((b) => (b.props.code.match(/komut ==/g) || []).length >= 3 && !x.sim.states.get(b.id)?.error),
      },
    ],
  },
  {
    id: 'interrupt',
    title: '8. Kesmeler (interrupt)',
    intro: 'Kesme, bir pinin seviyesi değiştiği anda ana programı durdurup küçük bir fonksiyonu (ISR) çalıştırır. Hızlı olayları kaçırmamak için kullanılır.',
    steps: [
      {
        text: 'Projeler › Modüller 2 › **Enkoderle LED parlaklığı** projesini aç.',
        check: (x) => boards(x).some((b) => /attachInterrupt/.test(b.props.code)),
        sticky: true,
      },
      {
        text: 'Enkoderi seç ve **⟳ Sağa çevir** ile parlaklığı 8’e çıkar.',
        hint: 'Her tık CLK pininde bir düşen kenar üretir; donus() fonksiyonu bu anda çalışır.',
        check: (x) => serialLast(x) === '8' || serialLast(x) === '9' || serialLast(x) === '10',
      },
      {
        text: 'Enkoderin düğmesine (SW) bas: seviye 0’a dönsün.',
        check: (x) => serialLast(x) === '0',
      },
    ],
  },
  {
    id: 'debug',
    title: '9. Hata ayıklama (breakpoint)',
    intro: 'Kesme noktası (breakpoint) programı istediğin satırda durdurur; değişkenleri inceler, satır satır ilerlersin.',
    steps: [
      { text: 'Bir **Arduino** kartı olan bir proje aç (ör. Arduino › Potansiyometre).', check: (x) => boards(x).length > 0, sticky: true },
      {
        text: 'Kartı seç → **Kodu düzenle** → `loop` içindeki bir satırın numarasına tıklayıp kırmızı nokta (kesme noktası) koy, kaydet.',
        check: (x) => boards(x).some((b) => b.props.breakpoints?.length > 0),
      },
      {
        text: 'Program o satırda **dursun**; Hata ayıklayıcı panelinde değişkenleri gör.',
        check: (x) => boards(x).some((b) => x.sim.states.get(b.id)?.rt?.paused),
        sticky: true,
      },
      {
        text: '**⤼ Adım (F10)** ile birkaç satır ilerle, sonra **Kesme noktalarını sil** ve **▶ Devam (F8)**.',
        check: (x) => boards(x).every((b) => !b.props.breakpoints?.length) && boards(x).some((b) => !x.sim.states.get(b.id)?.rt?.paused),
      },
    ],
  },
];

/** Ders panelini oluşturur. */
export class LessonPanel {
  constructor(root) {
    this.root = root;
    this.index = 0;
    this.done = new Map(); // ders id -> Set(adım)
    this.render();
  }

  get lesson() {
    return LESSONS[this.index];
  }

  render() {
    const l = this.lesson;
    const done = this.done.get(l.id) || new Set();
    const current = l.steps.findIndex((_, i) => !done.has(i));
    const md = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
    this.root.innerHTML = `
      <div class="lesson-nav">
        <select class="lesson-select" aria-label="Ders seç">${LESSONS.map((x, i) => `<option value="${i}" ${i === this.index ? 'selected' : ''}>${x.title}${this.done.get(x.id)?.size === x.steps.length ? ' ✓' : ''}</option>`).join('')}</select>
      </div>
      <p class="hint">${md(l.intro)}</p>
      <ol class="lesson-steps">
        ${l.steps
          .map((s, i) => {
            const ok = done.has(i);
            const cur = i === current;
            return `<li class="${ok ? 'ok' : ''} ${cur ? 'cur' : ''}"><span class="mark">${ok ? '✓' : i + 1}</span><div>${md(s.text)}${cur && s.hint ? `<details><summary>İpucu</summary>${md(s.hint)}</details>` : ''}</div></li>`;
          })
          .join('')}
      </ol>
      ${current < 0 ? `<div class="lesson-done">🎉 Tebrikler! Bu dersi tamamladın.${this.index < LESSONS.length - 1 ? ' <button class="primary small next-lesson">Sonraki ders →</button>' : ''}</div>` : ''}
      <p class="hint">Görevler devre üzerinde otomatik kontrol edilir. Boş tezgâhla başlamak için araç çubuğunda “🗋 Yeni”.</p>`;
    this.root.querySelector('.lesson-select').onchange = (e) => {
      this.index = Number(e.target.value);
      this.render();
    };
    const nx = this.root.querySelector('.next-lesson');
    if (nx)
      nx.onclick = () => {
        this.index++;
        this.render();
      };
  }

  /** Devre durumu değiştikçe çağrılır; yeni tamamlanan adım varsa true. */
  update(ctx) {
    const l = this.lesson;
    if (!this.done.has(l.id)) this.done.set(l.id, new Set());
    const done = this.done.get(l.id);
    let changed = false;
    // sırayla: önceki adımlar tamamlanmadan sonrakine geçilmez
    for (let i = 0; i < l.steps.length; i++) {
      if (done.has(i)) continue;
      let ok = false;
      try {
        ok = l.steps[i].check(ctx);
      } catch {
        ok = false;
      }
      if (!ok) break;
      done.add(i);
      changed = true;
    }
    if (changed) this.render();
    return changed;
  }
}
