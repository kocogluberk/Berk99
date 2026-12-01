// Parça teknik bilgi kartları (datasheet özeti): teknik değerler, pin açıklamaları, çalışma prensibi, tipik kullanım, uyarılar.
// specs bir dizi ya da bileşene göre dizi döndüren fonksiyon olabilir (seçili model/varyant).
import { BJT_MODELS, NMOS_MODELS, DIODE_MODELS, LED_COLORS } from './semi.js';
import { BOARDS } from '../mcu/boards.js';

const W = (v) => `${String(v).replace('.', ',')}`;

const gate = (fn, formula) => ({
  specs: [['Besleme (VCC)', '2 – 6 V'], ['Kapı sayısı', fn === 'NOT' ? '6 (tek girişli)' : '4 (iki girişli)'], ['Çıkış akımı', '±25 mA (en çok)'], ['Giriş eşikleri (5 V)', 'LOW < 1,5 V · HIGH > 3,5 V'], ['Yayılma gecikmesi', '~8 ns'], ['Kılıf', 'DIP-14']],
  pins: { VCC: 'Besleme (+), pin 14', GND: 'Toprak, pin 7', A: 'Kapı girişi A', B: 'Kapı girişi B', Y: 'Kapı çıkışı' },
  principle: `İçinde CMOS transistörlerden oluşan ${fn} kapıları vardır. Mantık işlemi: ${formula}. Çıkış, girişlere göre VCC’ye ya da GND’ye bağlanır.`,
  usage: ['Dijital karar devreleri, kilit/alarm koşulları', 'Sinyal ters çevirme ve tamponlama', 'Ders 6.1 (mantık kapıları)'],
  cautions: ['Kullanılmayan girişleri GND ya da VCC’ye bağla — boşta bırakma.', 'VCC ile GND arasına 100 nF dekuplaj kondansatörü koy.', 'Çıkışa doğrudan LED bağlarken seri direnç kullan.'],
});

const module = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });

export const DATASHEETS = {
  // ---------------------------------------------------------------- kaynaklar
  battery: {
    specs: (c) => [
      ['Model', c.props.model === 'custom' ? 'Özel' : c.props.model],
      ['Anma gerilimi', `${W(c.props.voltage)} V`],
      ['İç direnç', `${W(c.props.internalR)} Ω`],
      ['Kapasite', c.props.capacity ? `${c.props.capacity} mAh` : '—'],
      ['Şarj edilebilir', c.props.rechargeable ? 'Evet' : 'Hayır'],
    ],
    pins: { '+': 'Pozitif uç (yüksek potansiyel)', '−': 'Negatif uç (devrenin GND’si olarak kullanılabilir)' },
    principle: 'Kimyasal enerjiyi elektrik enerjisine çevirir. Gerçek pil = ideal gerilim kaynağı + seri iç direnç; çekilen akım arttıkça uç gerilimi düşer (V = E − I·r).',
    usage: ['AA/AAA: düşük akımlı taşınabilir cihazlar', '9 V: ölçü aletleri, küçük devreler (iç direnci yüksek)', 'Li-ion 18650: yüksek akım, şarj edilebilir', 'CR2032: saat, uzaktan kumanda, RTC yedeği'],
    cautions: ['Uçlarını kısa devre etme: ısınır, lityum piller tutuşabilir.', 'Farklı doluluktaki pilleri paralel bağlama.', 'Li-ion hücreleri 3,0 V’un altına boşaltma.'],
  },
  dcsupply: {
    specs: (c) => [['Çıkış', `0 – 30 V (ayar: ${W(c.props.voltage)} V)`], ['İç direnç', `${W(c.props.internalR)} Ω`], ['Tip', 'Laboratuvar tipi ayarlı DC kaynak']],
    pins: { '+': 'Pozitif çıkış (kırmızı)', '−': 'Negatif çıkış (siyah, GND)' },
    principle: 'Şebeke gerilimini düşürüp doğrultur ve geri beslemeli bir regülatörle ayarlanan sabit bir DC gerilime çevirir.',
    usage: ['Devre denemeleri', 'Farklı gerilimlerde ölçüm', 'Ohm yasası deneyleri (Ders 2.1)'],
    cautions: ['Gerçek kaynaklarda akım sınırını düşük ayarlayarak başla.', 'Polariteye dikkat et.'],
  },
  solar: {
    specs: (c) => [['Açık devre gerilimi (Voc)', `${c.props.voc} V`], ['Panel gücü', `${W(c.props.watts)} W (1000 W/m²)`], ['Kısa devre akımı (Isc)', `≈ ${((c.props.watts / c.props.voc) * 1.25 * 1000).toFixed(0)} mA`], ['Işık', `${c.props.irradiance} W/m²`]],
    pins: { '+': 'Pozitif çıkış', '−': 'Negatif çıkış' },
    principle: 'Fotovoltaik etki: ışık fotonları silisyum p-n ekleminde elektron-boşluk çiftleri oluşturur. Panel bir akım kaynağı + paralel diyot gibi davranır; akım ışıkla orantılıdır.',
    usage: ['Pil/süperkapasitör şarjı (Schottky diyot ile)', 'Bahçe lambaları, sensör istasyonları'],
    cautions: ['Pile bağlarken ters akımı önlemek için seri diyot kullan.', 'En yüksek güç, Voc’nin ~%80’inde alınır (MPP).'],
  },
  acsource: {
    specs: (c) => [['Gerilim (RMS)', `${c.props.vrms} V`], ['Tepe gerilimi', `${(c.props.vrms * Math.SQRT2).toFixed(1)} V`], ['Frekans', `${c.props.freq} Hz`]],
    pins: { L: 'Faz', N: 'Nötr' },
    principle: 'Sinüs biçiminde, yönü saniyede f kez değişen gerilim üretir: v(t) = Vp·sin(2πft).',
    usage: ['Trafo ve doğrultma deneyleri (Ders 5.3)', 'RMS ölçümü (Ders 5.1)'],
    cautions: ['Gerçek şebeke (230 V) öldürücüdür; deneyler yalıtım trafosu üzerinden ve düşük gerilimle yapılır.'],
  },
  ground: {
    specs: [['Potansiyel', '0 V (referans)']],
    pins: { GND: 'Referans noktası' },
    principle: 'Tüm gerilimlerin ölçüldüğü ortak referans noktasıdır. Devrede bir düğümü 0 V olarak tanımlar.',
    usage: ['Ölçümler için referans', 'Birden çok kaynağın ortak eksi ucu'],
    cautions: ['Farklı devrelerin GND’leri birleştirilmeden aralarında sinyal taşınamaz.'],
  },
  note: { specs: [['Elektriksel etki', 'Yok']], pins: {}, principle: 'Devreye açıklama yazmak için kullanılır; simülasyona katılmaz.', usage: ['Devreyi belgelemek', 'Ders ve proje notları'], cautions: [] },

  // ---------------------------------------------------------------- pasifler
  resistor: {
    specs: (c) => [
      ['Tip', { carbon: 'Karbon film', metal: 'Metal film', wire: 'Tel sargılı' }[c.props.kind || 'carbon']],
      ['Direnç', `${c.props.resistance} Ω`],
      ['Tolerans', `±%${c.props.tolerance}`],
      ['Anma gücü', `${W(c.props.ratedPower)} W`],
      ['En yüksek akım (anma gücünde)', `${(Math.sqrt(c.props.ratedPower / c.props.resistance) * 1000).toFixed(1)} mA`],
      ['Sıcaklık katsayısı', c.props.kind === 'metal' ? '±50 ppm/°C' : '±250–500 ppm/°C'],
    ],
    pins: { 1: 'Uç 1 (kutupsuz)', 2: 'Uç 2 (kutupsuz)' },
    principle: 'Akıma karşı koyarak gerilim düşürür: V = I·R. Harcanan güç P = I²·R ısıya dönüşür. Karbon film ucuz ve genel amaçlı, metal film daha hassas ve düşük gürültülü, tel sargılı yüksek güçlüdür.',
    usage: ['LED akımını sınırlamak', 'Gerilim bölücü', 'Pull-up / pull-down', 'Transistör baz akımı'],
    cautions: ['Anma gücünün yarısında çalıştır.', 'Renk kodunu okurken tolerans bandını sağa al.'],
  },
  potentiometer: {
    specs: (c) => [['Toplam direnç', `${c.props.resistance} Ω`], ['Konum', `%${c.props.position}`], ['Tip', c.props.style === 'trimmer' ? 'Trimpot (ayar tornavidası)' : 'Döner, milli'], ['Eğri', 'Doğrusal (B)'], ['Anma gücü', '0,1–0,5 W']],
    pins: { 1: 'Direnç ucu 1', Orta: 'Silici (wiper): ayarlı çıkış', 3: 'Direnç ucu 3' },
    principle: 'Direnç izinin üzerinde kayan bir silici, izi iki parçaya böler. Uçlar kaynağa bağlanırsa orta uç ayarlı bir gerilim bölücü çıkışı verir.',
    usage: ['Ses/parlaklık ayarı', 'Arduino analog girişi (Ders 6.6)', 'Op-amp eşik ayarı (Ders 4.5)'],
    cautions: ['Orta uçla bir dış ucu “ayarlı direnç” olarak kullanırken uçta direnç sıfıra inebilir; seri koruma direnci ekle.'],
  },
  ldr: {
    specs: (c) => [['Aydınlıkta (1000 lx)', '~250 Ω'], ['Loşta (10 lx)', '~10 kΩ'], ['Karanlıkta', '> 1 MΩ'], ['Tepki süresi', '20–30 ms'], ['Ortam ışığı', `${c.props.lux} lx`]],
    pins: { 1: 'Uç 1', 2: 'Uç 2' },
    principle: 'Kadmiyum sülfür (CdS) yarı iletkeni ışık aldıkça daha fazla serbest yük taşıyıcısı üretir; direnci ışıkla düşer.',
    usage: ['Gece lambası, alacakaranlık anahtarı', 'Işık seviyesi ölçümü (bölücü + ADC)'],
    cautions: ['Yavaştır; hızlı ışık sinyalleri için fototransistör kullan.'],
  },
  ntc: {
    specs: (c) => [['R25', '10 kΩ'], ['B değeri', '3950 K'], ['Aralık', '−40 … +125 °C'], ['Sıcaklık', `${c.props.temperature} °C`]],
    pins: { 1: 'Uç 1', 2: 'Uç 2' },
    principle: 'Negatif sıcaklık katsayılı termistör: ısındıkça direnci üstel olarak düşer. R = R25·e^(B·(1/T − 1/298,15)).',
    usage: ['Sıcaklık ölçümü', 'Aşırı ısınma koruması', 'Akım darbesi sınırlama'],
    cautions: ['Ölçüm akımını küçük tut; kendi kendini ısıtır.'],
  },
  capacitor: {
    specs: (c) => [['Tip', c.props.kind === 'film' ? 'Polyester film (MKT)' : 'Seramik disk'], ['Kapasite', `${c.props.capacitance} µF`], ['Kod', c.props.kind === 'film' ? 'ör. 104J = 100 nF ±%5' : 'ör. 104 = 10×10⁴ pF = 100 nF'], ['Dayanma gerilimi', `${c.props.ratedVoltage} V`], ['Tolerans', `±%${c.props.tolerance}`], ['Kutup', 'Yok']],
    pins: { 1: 'Uç 1', 2: 'Uç 2' },
    principle: 'İki iletken plaka arasında yalıtkan bulunur; gerilim uygulanınca plakalarda yük birikir: Q = C·V. AC’de reaktansı X = 1/(2πfC).',
    usage: ['Dekuplaj (entegrelerin besleme bacaklarına 100 nF)', 'Filtreler, kuplaj', '555 kontrol pini (10 nF)'],
    cautions: ['Seramiklerin kapasitesi gerilim ve sıcaklıkla değişebilir; zamanlama için film tercih et.'],
  },
  electrolytic: {
    specs: (c) => [['Kapasite', `${c.props.capacitance} µF`], ['Dayanma gerilimi', `${c.props.ratedVoltage} V`], ['Tolerans', `±%${c.props.tolerance}`], ['Sıcaklık', '105 °C sınıfı'], ['Kutup', 'VAR — şeritli taraf (−)']],
    pins: { '+': 'Anot (uzun bacak)', '−': 'Katot (kısa bacak, gövdedeki şerit)' },
    principle: 'Alüminyum folyo üzerindeki çok ince oksit tabakası yalıtkan görevi görür; bu sayede küçük hacimde büyük kapasite elde edilir. Oksit yalnızca bir yönde dayanıklıdır.',
    usage: ['Güç kaynağı filtreleme (Ders 5.3)', 'RC zamanlama (Ders 3.4)', 'Enerji deposu'],
    cautions: ['Ters bağlanırsa ya da dayanma gerilimi aşılırsa ısınır ve patlar.', 'Gerilimin en az 1,5 katı dayanımlı olanı seç.', 'Üstteki K çentiği basınç tahliyesidir.'],
  },
  supercap: {
    specs: (c) => [['Kapasite', `${c.props.capacitance / 1e6} F`], ['Dayanma gerilimi', '5,5 V'], ['İç direnç (ESR)', '~30 Ω (küçük tipler)'], ['Kutup', 'VAR']],
    pins: { '+': 'Pozitif uç', '−': 'Negatif uç' },
    principle: 'Elektrot yüzeyindeki çift katmanda çok büyük alanda yük depolar (elektrikli çift katman kondansatörü).',
    usage: ['Saat/RTC yedekleme', 'Güneş enerjili düşük güçlü cihazlar', 'Kısa süreli enerji tamponu'],
    cautions: ['5,5 V’u aşma; seri bağlamada dengeleme direnci gerekir.'],
  },
  inductor: {
    specs: (c) => [['Endüktans', `${c.props.inductance} mH`], ['Sargı direnci', `${c.props.resistance} Ω`], ['Doyma akımı', 'Modele bağlı']],
    pins: { 1: 'Uç 1', 2: 'Uç 2' },
    principle: 'Akım manyetik alanda enerji depolar; akım değişimine karşı gerilim üretir: V = L·dI/dt.',
    usage: ['Anahtarlamalı güç kaynakları (buck/boost)', 'LC filtreler', 'Parazit bastırma'],
    cautions: ['Akım aniden kesilirse yüksek gerilim darbesi oluşur.'],
  },
  fuse: {
    specs: (c) => [['Anma akımı', `${c.props.rating} A`], ['Tip', 'Hızlı atan (F), cam gövde 5×20 mm'], ['Durum', c.props.blown ? 'ATMIŞ' : 'Sağlam']],
    pins: { 1: 'Uç 1', 2: 'Uç 2' },
    principle: 'İnce tel, anma akımının üstünde I²·R ısısıyla erir ve devreyi açar.',
    usage: ['Kısa devre koruması (Ders 1.2)', 'Güç girişlerinde'],
    cautions: ['Atan sigortayı daha büyük değerliyle değiştirme; önce arızayı bul.'],
  },
  transformer: {
    specs: (c) => [['Sarım oranı (Ns/Np)', `${c.props.ratio}`], ['230 V girişte çıkış', `${(230 * c.props.ratio).toFixed(1)} V RMS`], ['Yalıtım', 'Primer–sekonder galvanik yalıtım']],
    pins: { 'P1': 'Primer uç 1', 'P2': 'Primer uç 2', 'S1': 'Sekonder uç 1', 'S2': 'Sekonder uç 2' },
    principle: 'Primerdeki AC akım çekirdekte değişken manyetik akı oluşturur; bu akı sekonderde sarım sayısıyla orantılı gerilim indükler: Vs/Vp = Ns/Np.',
    usage: ['Şebekeyi düşük gerilime indirmek (Ders 5.3)', 'Yalıtım'],
    cautions: ['DC’de çalışmaz; DC verilirse primer yalnızca tel direnci gibi davranır.'],
  },

  // ---------------------------------------------------------------- giriş / çıkış
  switch: { specs: [['Tip', 'SPST (aç/kapa)'], ['Kontak direnci', '< 50 mΩ'], ['Anma', '250 V / 3 A (tipik)']], pins: { 1: 'Uç 1', 2: 'Uç 2' }, principle: 'Mekanik bir dil iki kontağı birleştirir ya da ayırır.', usage: ['Güç anahtarı', 'Mod seçimi'], cautions: ['Endüktif yüklerde kontaklarda ark oluşur.'] },
  button: { specs: [['Tip', 'Anlık (tact switch, 6×6 mm)'], ['Kontak', 'Normalde açık (NO)'], ['Ömür', '~100 000 basış'], ['Zıplama', '1–10 ms']], pins: { 1: 'Uç 1', 2: 'Uç 2' }, principle: 'Basılı tutulduğu sürece iki ucu birleştirir. Gerçek tact switch’in 4 bacağı vardır, karşılıklı ikişer bacak içeride bağlıdır.', usage: ['Mikrodenetleyici girişi (Ders 6.5)', 'Sıfırlama düğmesi'], cautions: ['Zıplama (bounce) yüzünden bir basış birden çok sayılabilir; debounce uygula.'] },
  spdt: { specs: [['Tip', 'SPDT (tek kutup, iki konum)'], ['Kontak direnci', '< 50 mΩ']], pins: { A: 'Konum A', COM: 'Ortak uç', B: 'Konum B' }, principle: 'Ortak uç ya A’ya ya da B’ye bağlanır.', usage: ['Vavien (iki yerden kontrol)', 'Kaynak seçimi, şarj/deşarj (Ders 3.4)'], cautions: [] },
  dipswitch: { specs: [['Anahtar sayısı', '4'], ['Anma', '24 V / 25 mA (sinyal)']], pins: { '1–4': 'Alt sıradaki bacaklar', '1′–4′': 'Karşı bacaklar' }, principle: 'Her küçük anahtar bir bacağı karşısındakine bağlar.', usage: ['Adres/ayar seçimi', 'İkili sayı girişi'], cautions: ['Yalnızca sinyal akımları içindir.'] },
  reed: { specs: [['Kontak', 'Normalde açık'], ['Çekme mesafesi', '~10–20 mm (mıknatısa göre)'], ['Anma', '0,5 A / 100 V']], pins: { 1: 'Uç 1', 2: 'Uç 2' }, principle: 'Cam tüp içindeki iki ferromanyetik dil mıknatıs alanında mıknatıslanıp birbirini çeker.', usage: ['Kapı/pencere alarmı', 'Bisiklet hız sensörü', 'Seviye şamandırası'], cautions: ['Cam kırılgandır; bacakları gövdenin dibinden bükme.'] },
  tilt: { specs: [['Kontak', 'Dik konumda kapalı'], ['Açı', '~±15° eğimde açılır']], pins: { 1: 'Uç 1', 2: 'Uç 2' }, principle: 'İçindeki metal bilye dikken iki kontağı birleştirir, eğilince kayar.', usage: ['Devrilme alarmı', 'Oyuncaklar'], cautions: ['Titreşimde açılıp kapanabilir; yazılımla filtrele.'] },
  relay: {
    specs: (c) => [['Bobin gerilimi', `${c.props.coilVoltage} V`], ['Bobin direnci', '70 Ω (≈ 71 mA)'], ['Kontak', '10 A 250 V AC / 10 A 30 V DC'], ['Çekme / bırakma', '~45 mA / ~20 mA']],
    pins: { 'Bobin+': 'Bobin ucu +', 'Bobin−': 'Bobin ucu −', COM: 'Ortak kontak', NO: 'Normalde açık', NC: 'Normalde kapalı' },
    principle: 'Bobinden geçen akım bir elektromıknatıs oluşturur ve kontak dilini çekerek COM’u NC’den NO’ya aktarır. Kontrol devresi ile yük devresi elektriksel olarak ayrıdır.',
    usage: ['Düşük gerilimle şebeke yükü kontrolü', 'Motor yön değiştirme'],
    cautions: ['Bobini transistörle sür ve bobine ters paralel diyot koy.', 'Arduino pini bobini doğrudan süremez (70 mA).'],
  },
  lamp: { specs: (c) => [['Direnç (sıcak)', `${c.props.resistance} Ω`], ['Anma gücü', `${c.props.ratedPower} W`], ['Anma akımı', `${(Math.sqrt(c.props.ratedPower / c.props.resistance) * 1000).toFixed(0)} mA`]], pins: { 1: 'Uç 1', 2: 'Uç 2' }, principle: 'Tungsten flaman akımla ~2500 °C’ye ısınıp ışık yayar. Soğukken direnci ~10 kat daha küçüktür (ilk açılış akımı).', usage: ['Gösterge, temel devre deneyleri'], cautions: ['Anma gücünün 2 katında flaman kopar.'] },
  motor: { specs: (c) => [['Sargı direnci', `${c.props.resistance} Ω`], ['Anma gücü', `${c.props.ratedPower} W`], ['Tip', 'Fırçalı DC motor']], pins: { 1: 'Uç 1', 2: 'Uç 2' }, principle: 'Manyetik alandaki akım taşıyan sargıya kuvvet etki eder (Lorentz). Fırçalar akım yönünü değiştirerek dönmeyi sürdürür. Yön, akım yönüne bağlıdır.', usage: ['Fan, tekerlek, pompa', 'Transistör/MOSFET/L293D ile sürülür (Ders 4.3)'], cautions: ['Endüktif yük: anahtarlarken serbest geçiş diyotu kullan.', 'Kalkışta akım anma değerinin birkaç katıdır.'] },
  buzzer: { specs: [['Tip', 'Aktif buzzer (dahili osilatör)'], ['Gerilim', '3–12 V'], ['Akım', '~25 mA (5 V)'], ['Frekans', '~2,3 kHz']], pins: { '+': 'Pozitif (uzun bacak)', '−': 'Negatif' }, principle: 'Gerilim verilince içteki osilatör piezo diski titreştirir.', usage: ['Uyarı sesi', 'Arduino tone() ile melodi (pasif buzzer)'], cautions: ['Kutupludur.'] },
  speaker: { specs: [['Empedans', '8 Ω'], ['Anma gücü', '0,5 W'], ['Frekans aralığı', '~300 Hz – 10 kHz']], pins: { '+': 'Pozitif', '−': 'Negatif' }, principle: 'Bobin, mıknatısın alanında akım yönüne göre itilir/çekilir ve koni zarını titreştirir.', usage: ['Ses çıkışı (transistör/amfi ile)'], cautions: ['Mikrodenetleyici pinine doğrudan bağlama: 5 V / 8 Ω = 625 mA!'] },
  ammeter: { specs: [['İç direnç', '0,01 Ω'], ['Bağlantı', 'Seri']], pins: { '+': 'Akımın girdiği uç', '−': 'Akımın çıktığı uç' }, principle: 'Üzerinden geçen akımı ölçer; devreyi bozmamak için direnci çok küçüktür.', usage: ['Akım ölçümü (Ders 1.1)'], cautions: ['Asla bir kaynağın uçlarına paralel bağlama.'] },
  voltmeter: { specs: [['İç direnç', '10 MΩ'], ['Bağlantı', 'Paralel']], pins: { '+': 'Yüksek potansiyel', '−': 'Referans' }, principle: 'İki nokta arasındaki gerilimi ölçer; devreden neredeyse akım çekmez.', usage: ['Gerilim ölçümü'], cautions: [] },

  // ---------------------------------------------------------------- yarı iletkenler
  diode: {
    specs: (c) => {
      const m = DIODE_MODELS[c.props.model] || DIODE_MODELS['1N4007'];
      return [['Model', c.props.model], ['İleri akım (Ifmax)', `${m.imax} A`], ['Ters gerilim (Vrrm)', `${m.vrrm} V`], ['İleri gerilim', '~0,7 V'], ['Kılıf', m.pkg]];
    },
    pins: { Anot: 'Akımın girdiği uç (+)', Katot: 'Akımın çıktığı uç, bantlı taraf (−)' },
    principle: 'P-N eklemi: anot katoda göre ~0,7 V yüksek olunca iletir, ters yönde yalıtır.',
    usage: ['Doğrultma (1N4007, 1N5408)', 'Hızlı sinyal ve koruma (1N4148)', 'Serbest geçiş diyotu', 'Ters polarite koruması'],
    cautions: ['Akımı sınırlamaz — seri direnç ya da yük gerekir.'],
  },
  schottky: { specs: [['Model', '1N5819'], ['Ifmax', '1 A'], ['Vrrm', '40 V'], ['İleri gerilim', '~0,3–0,45 V'], ['Kılıf', 'DO-41']], pins: { Anot: 'Anot', Katot: 'Katot (bant)' }, principle: 'Metal–yarı iletken eklemi: düşük ileri gerilim ve çok hızlı anahtarlama.', usage: ['Güneş paneli → pil (Ders: güneş şarjı)', 'Anahtarlamalı güç kaynakları'], cautions: ['Ters kaçak akımı silisyum diyottan büyüktür.'] },
  zener: { specs: (c) => [['Zener gerilimi (Vz)', `${W(c.props.vz)} V`], ['Güç', '0,5 W'], ['Test akımı', '5 mA']], pins: { Anot: 'Anot', Katot: 'Katot (bant) — + tarafa bağlanır' }, principle: 'Ters yönde Vz geriliminde kontrollü kırılmaya girer ve gerilimi sabitler.', usage: ['Basit gerilim regülasyonu (seri dirençle)', 'Aşırı gerilim koruması'], cautions: ['Seri direnç şart; güç sınırını aşma: P = Vz·Iz.'] },
  led: {
    specs: (c) => {
      const col = LED_COLORS[c.props.color] || LED_COLORS.red;
      return [['Renk', col.name], ['Boyut', `${c.props.size || 5} mm`], ['Lens', c.props.lens === 'clear' ? 'Şeffaf' : 'Difüz'], ['İleri gerilim (Vf)', `${W(col.vf)} V`], ['Nominal akım', '20 mA'], ['En yüksek akım', '~40 mA'], ['Ters gerilim', '5 V']];
    },
    pins: { 'Anot (+)': 'Uzun bacak', 'Katot (−)': 'Kısa bacak, gövdenin düz kenarı; içteki büyük örs' },
    principle: 'Elektronlar boşluklarla birleşirken enerjilerini foton olarak verir; renk malzemeye ve bant aralığına bağlıdır.',
    usage: ['Gösterge ışığı', 'R = (V − Vf) / I ile seri dirençle (Ders 3.3)'],
    cautions: ['Seri direnç olmadan yanar.', 'Ters 5 V’un üstünde zarar görür.'],
  },
  rgbled: { specs: [['Tip', 'Ortak katot'], ['Vf (K/Y/M)', '1,9 / 2,2 / 3,0 V'], ['Akım (her renk)', '20 mA']], pins: { Kırmızı: 'Kırmızı anot', 'Ortak (−)': 'Ortak katot (en uzun bacak)', Yeşil: 'Yeşil anot', Mavi: 'Mavi anot' }, principle: 'Tek gövdede üç LED; PWM ile renkler karıştırılır.', usage: ['Renkli gösterge, ambiyans'], cautions: ['Her renge ayrı seri direnç.'] },
  sevenseg: { specs: [['Tip', 'Ortak katot'], ['Segment akımı', '10–20 mA'], ['Vf', '~2 V']], pins: { 'a–g': 'Segment anotları', dp: 'Ondalık nokta', COM: 'Ortak katot' }, principle: '7 çubuk LED’in hangilerinin yandığına göre rakam oluşur.', usage: ['Sayaç, saat (Ders: 7 segment)'], cautions: ['Her segmente direnç; çoklu hane için çoklama ya da TM1637/MAX7219.'] },
  irled: { specs: [['Dalga boyu', '940 nm'], ['Vf', '~1,25 V'], ['Akım', '20–100 mA']], pins: { 'Anot (+)': 'Uzun bacak', 'Katot (−)': 'Kısa bacak' }, principle: 'Göze görünmeyen kızılötesi ışık yayar (telefon kamerasıyla görülebilir).', usage: ['Uzaktan kumanda vericisi', 'Engel/çizgi sensörü'], cautions: ['Seri direnç şart.'] },
  phototr: { specs: (c) => [['Tepe hassasiyet', '~880–940 nm'], ['Işık akımı (1000 lx)', '~1,5 mA'], ['Karanlık akım', '< 100 nA'], ['Işık', `${c.props.lux} lx`]], pins: { 'Kollektör (C)': 'Kısa bacak', 'Emiter (E)': 'Uzun bacak' }, principle: 'Baz bölgesine düşen ışık baz akımı yerine geçer; transistör kazancıyla yükseltilmiş akım akar.', usage: ['Işık bariyeri, IR alıcı', 'Hızlı ışık ölçümü'], cautions: ['Emiter–kollektör yönüne dikkat.'] },
  npn: {
    specs: (c) => {
      const m = BJT_MODELS.npn[c.props.model] || BJT_MODELS.npn.BC547;
      return [['Model', c.props.model], ['Kazanç (hFE)', `~${m.bf}`], ['Ic (en çok)', `${m.icmax * 1000} mA`], ['Vceo', `${m.vceo} V`], ['Güç', `${W(m.pRated)} W`], ['Vbe (iletim)', '~0,65–0,7 V'], ['Kılıf', m.pkg]];
    },
    pins: { C: 'Kollektör — yük buraya', B: 'Baz — kontrol akımı (seri dirençle)', E: 'Emiter — genelde GND' },
    principle: 'Küçük baz akımı, β katı kollektör akımını kontrol eder: Ic = β·Ib. Doyumda anahtar, aktif bölgede yükselteç olarak çalışır.',
    usage: ['LED/röle/motor anahtarlama (Ders 4.1)', 'Küçük sinyal yükselteci (Ders 4.2)'],
    cautions: ['Baz direnci olmadan bazı doğrudan sürmek transistörü bozar.', 'Bacak sırası modele göre değişebilir (BC547: C-B-E, 2N2222: E-B-C) — datasheet’e bak.'],
  },
  pnp: {
    specs: (c) => {
      const m = BJT_MODELS.pnp[c.props.model] || BJT_MODELS.pnp.BC557;
      return [['Model', c.props.model], ['Kazanç (hFE)', `~${m.bf}`], ['Ic (en çok)', `${m.icmax * 1000} mA`], ['Vceo', `−${m.vceo} V`], ['Güç', `${W(m.pRated)} W`], ['Kılıf', m.pkg]];
    },
    pins: { C: 'Kollektör — yük buradan GND’ye', B: 'Baz — emitere göre düşük olunca iletir', E: 'Emiter — genelde +V' },
    principle: 'NPN’in tümleyeni: akımlar ters yöndedir. Baz, emiterden ~0,7 V düşük olunca iletir.',
    usage: ['Yükü + taraftan anahtarlama (high-side)', 'Push-pull çıkış katları'],
    cautions: ['Bazı kapatmak için emitere (+V) çekmek gerekir.'],
  },
  nmos: {
    specs: (c) => {
      const m = NMOS_MODELS[c.props.model] || NMOS_MODELS.IRLZ44N;
      return [['Model', c.props.model], ['Eşik gerilimi Vgs(th)', `${m.vth} V`], ['Id (en çok)', `${m.idmax} A`], ['Vds (en çok)', `${m.vds} V`], ['Rds(on)', `${m.rds} Ω`], ['Güç (soğutucusuz)', `${m.pRated} W`], ['Kılıf', m.pkg]];
    },
    pins: { Gate: 'Kapı — gerilimle kontrol (akım çekmez)', Drain: 'Akaç — yük buraya', Source: 'Kaynak — genelde GND' },
    principle: 'Gate–source gerilimi eşiği aşınca kanal oluşur ve drain–source arası çok düşük dirençli bir anahtar olur. Gövde diyotu source → drain yönündedir.',
    usage: ['Motor, LED şerit, ısıtıcı anahtarlama', 'Arduino ile 5 V gate: IRLZ44N gibi mantık seviyeli modeller'],
    cautions: ['IRF540N tam iletim için ~10 V gate ister; 5 V ile yarı iletir ve ısınır.', 'Gate’i 100 kΩ ile GND’ye çek (boşta kalmasın).'],
  },
  pmos: { specs: [['Model', 'IRF9540'], ['Vgs(th)', '−2 … −4 V'], ['Id', '−19 A'], ['Vds', '−100 V'], ['Rds(on)', '0,2 Ω']], pins: { Gate: 'Kapı', Drain: 'Akaç — yüke', Source: 'Kaynak — +V' }, principle: 'Gate, source’tan yeterince düşük olunca iletir; yükü + taraftan anahtarlar.', usage: ['High-side anahtar', 'Ters polarite koruması'], cautions: ['Gate’i kapatmak için source gerilimine çek.'] },
  tip120: { specs: [['Kazanç', '~1000'], ['Ic', '5 A'], ['Vceo', '60 V'], ['Vbe(on)', '~1,4 V'], ['Vce(sat)', '~0,9–2 V'], ['Güç', '2 W (soğutucusuz), 65 W (soğutuculu)']], pins: { B: 'Baz', C: 'Kollektör (ve metal sekme)', E: 'Emiter' }, principle: 'İki transistör art arda (Darlington): kazançlar çarpılır.', usage: ['Motor, röle, solenoid sürme (Ders 4.3)'], cautions: ['Doyum gerilimi yüksektir: ısı = Vce·I.', 'Metal sekme kollektöre bağlıdır.'] },

  // ---------------------------------------------------------------- entegreler
  ne555: {
    specs: [['Besleme', '4,5 – 16 V'], ['Çıkış akımı', '±200 mA'], ['Frekans (astable)', 'f ≈ 1,44 / ((R1 + 2R2)·C)'], ['Eşikler', '⅓ ve ⅔ VCC'], ['Kılıf', 'DIP-8']],
    pins: { GND: '1 · Toprak', TRIG: '2 · Tetik: < ⅓VCC → çıkış HIGH', OUT: '3 · Çıkış', RESET: '4 · Aktif düşük sıfırlama (kullanılmıyorsa VCC)', CTRL: '5 · Kontrol (10 nF ile GND)', THR: '6 · Eşik: > ⅔VCC → çıkış LOW', DIS: '7 · Deşarj (açık kollektör)', VCC: '8 · Besleme' },
    principle: 'İki karşılaştırıcı, bir SR flip-flop ve bir deşarj transistöründen oluşur. Harici RC ile zamanlama yapar.',
    usage: ['Yanıp sönen LED (astable, Ders 4.6)', 'Tek atım zamanlayıcı (monostable)', 'PWM, ses üreteci'],
    cautions: ['CTRL pinine 10 nF koy, RESET’i boşta bırakma.'],
  },
  lm358: {
    specs: [['Besleme', '3 – 32 V (tek)'], ['Op-amp sayısı', '2'], ['Çıkış salınımı', '0 … VCC − 1,5 V'], ['Kazanç-bant genişliği', '1 MHz'], ['Kılıf', 'DIP-8']],
    pins: { OUT1: '1 · Çıkış 1', 'IN1−': '2 · Eviren giriş 1', 'IN1+': '3 · Evirmeyen giriş 1', GND: '4 · Toprak', 'IN2+': '5 · Evirmeyen giriş 2', 'IN2−': '6 · Eviren giriş 2', OUT2: '7 · Çıkış 2', VCC: '8 · Besleme' },
    principle: 'Girişler arasındaki farkı çok büyük kazançla yükseltir; geri beslemeyle kontrollü yükselteç, geri beslemesiz karşılaştırıcı olur.',
    usage: ['Karşılaştırıcı (Ders 4.5)', 'Sensör yükselteci, aktif filtre'],
    cautions: ['Çıkış VCC’ye tam çıkmaz (rail-to-rail değil).'],
  },
  hc00: gate('NAND', 'Y = ¬(A·B)'),
  hc08: gate('AND', 'Y = A·B'),
  hc32: gate('OR', 'Y = A + B'),
  hc86: gate('XOR', 'Y = A ⊕ B'),
  hc04: gate('NOT', 'Y = ¬A'),
  hc595: {
    specs: [['Besleme', '2 – 6 V'], ['Çıkış', '8 bit, ±35 mA (toplam 70 mA)'], ['Saat', '> 20 MHz'], ['Kılıf', 'DIP-16']],
    pins: { 'QA–QH': 'Paralel çıkışlar', SER: 'Seri veri girişi', SRCLK: 'Kaydırma saati', RCLK: 'Mandal (latch) saati', 'OE': 'Çıkış etkin (aktif düşük → GND)', SRCLR: 'Temizle (aktif düşük → VCC)', "QH'": 'Seri çıkış (zincirleme)', VCC: 'Besleme', GND: 'Toprak' },
    principle: 'Seri gelen bitleri kaydırma yazmacında toplar, RCLK kenarında paralel çıkışlara aktarır.',
    usage: ['3 pinle 8 (zincirle 16, 24…) çıkış', 'Arduino shiftOut()'],
    cautions: ['Toplam çıkış akımı sınırlı; çok LED için düşük akım ya da sürücü kullan.'],
  },
  hc74: { specs: [['Besleme', '2 – 6 V'], ['Flip-flop', '2 × D tipi, pozitif kenar'], ['Kılıf', 'DIP-14']], pins: { D: 'Veri girişi', CLK: 'Saat (yükselen kenar)', Q: 'Çıkış', 'Q̅': 'Ters çıkış', 'CLR̅': 'Temizle (aktif düşük)', 'PRE̅': 'Ayarla (aktif düşük)', VCC: 'Besleme', GND: 'Toprak' }, principle: 'Saat kenarında D’yi Q’ya kopyalar ve saklar.', usage: ['1 bit bellek (Ders 6.2)', 'Frekans bölücü (Q̅ → D)'], cautions: ['CLR̅/PRE̅ kullanılmıyorsa VCC’ye bağla.'] },
  cd4017: { specs: [['Besleme', '3 – 15 V'], ['Çıkış', '10 adet, ~1–2 mA'], ['Saat', '~5 MHz (10 V)'], ['Kılıf', 'DIP-16']], pins: { 'Q0–Q9': 'Sırayla HIGH olan çıkışlar', CLK: 'Saat (yükselen kenar)', RST: 'Sıfırla (HIGH → Q0)', INH: 'Saat engelle (HIGH → durur)', CO: 'Taşıma çıkışı (÷10)', VDD: 'Besleme', VSS: 'Toprak' }, principle: 'Johnson sayıcı: her saat kenarında HIGH çıkışı bir kaydırır.', usage: ['Yürüyen ışık (Ders 6.3)', 'Sıralı kontrol'], cautions: ['Çıkışlar zayıftır; LED’lere seri direnç ya da transistör kullan.'] },
  l293d: { specs: [['Mantık beslemesi (VCC1)', '4,5 – 7 V'], ['Motor beslemesi (VCC2)', '4,5 – 36 V'], ['Çıkış akımı', '600 mA (tepe 1,2 A) / kanal'], ['Kanal', '4 yarım köprü = 2 H-köprü'], ['Dahili koruma diyotları', 'Var (D sürümü)']], pins: { 'EN1,2': 'Kanal 1-2 etkin (PWM ile hız)', '1A/2A': 'Motor 1 yön girişleri', '1Y/2Y': 'Motor 1 çıkışları', 'VCC1': 'Mantık 5 V', 'VCC2': 'Motor gerilimi', GND: 'Toprak + soğutma (4 bacak)' }, principle: 'Her çıkış bir yarım köprüdür; iki çıkış arasına bağlanan motor, girişlerin durumuna göre ileri/geri döner.', usage: ['İki DC motor ya da bir step motor sürme'], cautions: ['Çıkışlarda ~1,4 V kayıp; ısınır. 600 mA’i aşma.'] },
  lm7805: { specs: [['Çıkış', '5 V ±%4'], ['Giriş', '7 – 35 V'], ['Akım', '1,5 A (soğutuculu)'], ['Düşme', '~2 V'], ['Kılıf', 'TO-220']], pins: { GİRİŞ: 'Giriş (≥ 7 V)', GND: 'Toprak (orta bacak, sekme)', ÇIKIŞ: '5 V çıkış' }, principle: 'Doğrusal regülatör: fazla gerilimi seri transistörde ısıya çevirerek çıkışı sabit tutar.', usage: ['5 V besleme (Ders 4.4)'], cautions: ['Kayıp = (Vgiriş − 5)·I; soğutucu gerekebilir.', 'Giriş ve çıkışa 0,33 µF / 0,1 µF kondansatör koy.'] },
  ams1117: { specs: [['Çıkış', '3,3 V'], ['Akım', '1 A'], ['Düşme', '~1,1 V']], pins: { GİRİŞ: 'Giriş (≥ 4,4 V)', GND: 'Toprak', ÇIKIŞ: '3,3 V çıkış' }, principle: 'Düşük düşmeli (LDO) doğrusal regülatör.', usage: ['ESP32/sensör beslemesi'], cautions: ['Çıkışa 10 µF tantal/elektrolitik gerekir.'] },
  lm317: { specs: [['Çıkış', '1,25 – 37 V (ayarlı)'], ['Akım', '1,5 A'], ['Referans', '1,25 V (OUT–ADJ)'], ['Formül', 'Vout = 1,25·(1 + R2/R1)'], ['Kılıf', 'TO-220']], pins: { ADJ: 'Ayar ucu (R1–R2 bölücüsü)', OUT: 'Çıkış', IN: 'Giriş' }, principle: 'Çıkış ile ADJ arasında sabit 1,25 V tutar; dirençlerle istenen çıkış ayarlanır.', usage: ['Ayarlı laboratuvar kaynağı', 'Sabit akım kaynağı (R = 1,25/I)'], cautions: ['R1 tipik 240 Ω.', 'Bacak sırası: ADJ, OUT, IN.'] },
  pc817: { specs: [['LED Vf', '1,2 V'], ['LED akımı', '5–20 mA'], ['CTR', '%50–600'], ['Yalıtım', '5000 V RMS'], ['Kılıf', 'DIP-4']], pins: { Anot: '1 · LED anot', Katot: '2 · LED katot', Emiter: '3 · Fototransistör emiter', Kollektör: '4 · Fototransistör kollektör' }, principle: 'İçteki LED ışığı fototransistörü iletime sokar; iki devre arasında yalnızca ışık geçer.', usage: ['Mikrodenetleyiciyi yüksek gerilimden yalıtmak', 'Seviye dönüştürme'], cautions: ['LED’e seri direnç.'] },
  lm35: { specs: [['Çıkış', '10 mV/°C (0 °C → 0 V)'], ['Aralık', '−55 … +150 °C'], ['Doğruluk', '±0,5 °C (25 °C)'], ['Besleme', '4 – 30 V'], ['Kılıf', 'TO-92']], pins: { '+Vs': 'Besleme', Vout: 'Analog çıkış', GND: 'Toprak' }, principle: 'Silisyum eklem geriliminin sıcaklıkla değişimini doğrusallaştırıp yükselten entegre sensör.', usage: ['Termometre (Ders 6.10)', 'Termostat'], cautions: ['Uzun kablolarda çıkışa 1 µF ve seri 75 Ω önerilir.'] },
  logicprobe: { specs: [['HIGH', '> 2 V (kırmızı)'], ['LOW', '< 0,8 V (yeşil)'], ['Belirsiz', 'sarı']], pins: { Uç: 'Ölçüm ucu', GND: 'Referans' }, principle: 'Ucunun gerilimini mantık eşikleriyle karşılaştırıp LED ile gösterir.', usage: ['Dijital devrede hata ayıklama'], cautions: [] },

  // ---------------------------------------------------------------- ölçü aletleri
  multimeter: { specs: [['Kademeler', 'V⎓, V∿ (RMS), A, Ω, süreklilik'], ['V iç direnci', '10 MΩ'], ['A iç direnci', '0,1 Ω'], ['Ω ölçüm akımı', '1 mA']], pins: { 'V/Ω/mA (+)': 'Kırmızı prob', 'COM (−)': 'Siyah prob' }, principle: 'Seçilen kademeye göre voltmetre, ampermetre ya da ohmmetre gibi davranır.', usage: ['Ders 1.3 (multimetre kullanımı)'], cautions: ['A kademesinde gerilim ölçme — kısa devre!', 'Direnci enerjisiz devrede ölç.'] },
  scope: { specs: [['Kanal', '2'], ['Zaman/bölme', '0,5 ms – 0,5 s'], ['V/bölme', '0,1 – 50 V'], ['Giriş direnci', '1 MΩ']], pins: { CH1: 'Kanal 1', CH2: 'Kanal 2', GND: 'Ortak toprak' }, principle: 'Gerilimi zamana göre çizer; dalga biçimi, frekans ve genlik okunur.', usage: ['Ders 5.2', 'Bode taraması (Ders 5.4)'], cautions: ['Prob GND’si devrenin GND’sine bağlanmalı.'] },
  funcgen: { specs: (c) => [['Dalga', c.props.waveform], ['Frekans', `${c.props.freq} Hz`], ['Genlik (tepe)', `${c.props.amplitude} V`], ['DC kayma', `${c.props.offset} V`]], pins: { Çıkış: 'Sinyal çıkışı', GND: 'Toprak' }, principle: 'Ayarlanabilir sinüs, kare, üçgen ve testere sinyali üretir.', usage: ['Filtre ve yükselteç testi'], cautions: [] },
  logic8: { specs: [['Kanal', '8 dijital'], ['Eşik', '~1,6 V'], ['Giriş direnci', 'Yüksek']], pins: { 'D0–D7': 'Kanallar', GND: 'Toprak' }, principle: 'Dijital seviyeleri zaman ekseninde kaydeder.', usage: ['Seri protokolleri (shiftOut, I2C) incelemek'], cautions: [] },
  bridge: { specs: [['Akım', '1–2 A'], ['Ters gerilim', '1000 V'], ['Kayıp', '~1,4 V (iki diyot)']], pins: { '+': 'DC +', '−': 'DC −', '~': 'AC girişler' }, principle: 'Dört diyotla AC’nin her iki yarım dalgasını aynı yöne çevirir.', usage: ['Güç kaynağı (Ders 5.3)'], cautions: ['Çıkışa filtre kondansatörü gerekir.'] },
  breadboard: { specs: (c) => [['Boyut', c.props.size === 'full' ? 'Tam (830 delik)' : 'Yarım (400 delik)'], ['Delik aralığı', '2,54 mm'], ['Kontak akımı', '~1 A']], pins: { 'a–e / f–j': 'Her sütundaki 5 delik birbirine bağlı', 'Raylar': '+ ve − hatlar boydan boya bağlı' }, principle: 'Yaylı metal şeritler takılan bacakları birbirine bağlar.', usage: ['Lehimsiz prototip (Ders 3.1)'], cautions: ['İki uçlu parçanın bacaklarını aynı sütuna takma.'] },
};

// ---------------------------------------------------------------- modüller
Object.assign(DATASHEETS, {
  servo: module([['Gerilim', '4,8 – 6 V'], ['Tork', '1,8 kg·cm'], ['Açı', '0 – 180°'], ['Sinyal', '50 Hz PWM, 1–2 ms darbe'], ['Akım', '~100–700 mA']], { '5V': 'Besleme (kırmızı)', GND: 'Toprak (kahverengi)', SİNYAL: 'PWM (turuncu)' }, 'İçinde DC motor, dişli kutusu ve konum potansiyometresi vardır; darbe genişliğine göre açıyı tutar.', ['Robot kolu, kapı kilidi'], ['Arduino 5V pininden çok servo besleme; ayrı kaynak kullan.']),
  lcd: module([['Ekran', '16×2 karakter'], ['Arayüz', 'I2C (PCF8574)'], ['Adres', '0x27 / 0x3F'], ['Besleme', '5 V']], { VCC: '5 V', GND: 'Toprak', SDA: 'I2C veri (Uno: A4)', SCL: 'I2C saat (Uno: A5)' }, 'HD44780 sürücülü karakter LCD; I2C genişletici 4 kabloyla bağlanır.', ['Sensör değerlerini göstermek'], ['Kontrastı arka trimpotla ayarla.']),
  hcsr04: module([['Menzil', '2 – 400 cm'], ['Çözünürlük', '~3 mm'], ['Frekans', '40 kHz'], ['Besleme', '5 V']], { VCC: '5 V', TRIG: 'Tetik (10 µs darbe)', ECHO: 'Yankı süresi çıkışı', GND: 'Toprak' }, 'Ultrasonik darbe gönderir, yankının dönüş süresinden mesafeyi hesaplar: d = t·343 / 2.', ['Park sensörü, engelden kaçan robot'], ['ECHO 5 V verir; 3,3 V kartlarda bölücü kullan.']),
  dht11: module([['Sıcaklık', '0 – 50 °C (±2 °C)'], ['Nem', '%20 – 90 (±%5)'], ['Örnekleme', '1 Hz'], ['Besleme', '3,3 – 5 V']], { VCC: 'Besleme', DATA: 'Tek telli veri (10 kΩ pull-up)', GND: 'Toprak' }, 'Kapasitif nem sensörü ve termistör; tek telli dijital protokolle veri gönderir.', ['Hava istasyonu'], ['Saniyede bir okumadan sık okuma.']),
  pir: module([['Menzil', '~7 m'], ['Açı', '~110°'], ['Çıkış', '3,3 V HIGH (hareket)'], ['Besleme', '5 – 20 V']], { VCC: 'Besleme', OUT: 'Dijital çıkış', GND: 'Toprak' }, 'Pasif kızılötesi: vücut ısısının hareketle değişimini algılar.', ['Alarm, otomatik aydınlatma'], ['Açılışta ~1 dk kalibrasyon süresi vardır.']),
  neopixel: module([['LED', 'WS2812B (RGB, adreslenebilir)'], ['Akım', '~60 mA/LED (tam beyaz)'], ['Veri', '800 kHz tek tel']], { '5V': 'Besleme', DIN: 'Veri girişi', GND: 'Toprak' }, 'Her LED kendi sürücüsünü taşır; veri zincir boyunca aktarılır.', ['Işık efektleri (Ders: gökkuşağı)'], ['Çok LED’de harici 5 V kaynak ve 1000 µF kondansatör.']),
  joystick: module([['Eksen', '2 × 10 kΩ potansiyometre'], ['Buton', 'Basma (SW)']], { '5V': 'Besleme', VRx: 'X ekseni analog', VRy: 'Y ekseni analog', SW: 'Buton (pull-up gerekli)', GND: 'Toprak' }, 'İki potansiyometre ve bir butondan oluşur.', ['Oyun kontrolü, robot sürme'], []),
  stepper: module([['Motor', '28BYJ-48, 5 V'], ['Adım', '2048 adım/tur (yarım adımda 4096)'], ['Sürücü', 'ULN2003 Darlington dizisi']], { 'IN1–IN4': 'Bobin sırası girişleri', '+5V': 'Besleme', GND: 'Toprak' }, 'Bobinler sırayla enerjilendirilerek rotor adım adım döner.', ['Hassas konumlama'], ['Yavaş ve düşük torklu; hızlı sürme adım kaçırır.']),
  soil: module([['Çıkış', 'Analog (ıslak → düşük)'], ['Besleme', '3,3 – 5 V']], { VCC: 'Besleme', AO: 'Analog çıkış', GND: 'Toprak' }, 'İki çubuk arasındaki iletkenlik (direnç) toprağın nemine göre değişir.', ['Otomatik sulama'], ['Sürekli beslenirse elektrolizle aşınır; yalnız ölçüm anında besle.']),
  oled: module([['Ekran', '128×64, tek renk'], ['Sürücü', 'SSD1306'], ['Arayüz', 'I2C (0x3C)'], ['Besleme', '3,3 – 5 V']], { GND: 'Toprak', VCC: 'Besleme', SCL: 'I2C saat', SDA: 'I2C veri' }, 'Her piksel kendi ışığını üretir (organik LED); arka ışık gerekmez.', ['Grafik ve metin gösterimi'], []),
  keypad: module([['Tuş', '16 (4×4 matris)'], ['Bağlantı', '8 kablo (4 satır + 4 sütun)']], { 'R1–R4': 'Satırlar', 'C1–C4': 'Sütunlar' }, 'Tuşlar satır-sütun kesişimlerinde; mikrodenetleyici satırları sırayla tarayıp sütunları okur.', ['Şifreli kilit'], []),
  encoder: module([['Adım', '20 tık/tur'], ['Çıkış', 'Kuadratür (CLK, DT)'], ['Buton', 'SW']], { GND: 'Toprak', '+': 'Besleme', SW: 'Buton', DT: 'Kanal B', CLK: 'Kanal A' }, '90° kaymalı iki kare dalga; hangisinin önde olduğu yönü verir.', ['Menü gezinme, ses ayarı (Ders 6.9)'], ['Kesme ile oku; zıplamaya karşı filtre.']),
  irrecv: module([['Taşıyıcı', '38 kHz'], ['Menzil', '~8 m'], ['Çıkış', 'Aktif düşük']], { OUT: 'Demodüle veri', GND: 'Toprak', VCC: 'Besleme' }, 'IR alıcı + bant geçiren filtre + demodülatör tek pakette.', ['Uzaktan kumanda ile kontrol'], []),
  tm1637: module([['Hane', '4 × 7 segment + iki nokta'], ['Arayüz', '2 telli (CLK, DIO)'], ['Parlaklık', '8 kademe']], { CLK: 'Saat', DIO: 'Veri', VCC: 'Besleme', GND: 'Toprak' }, 'Sürücü entegre segmentleri çoklayarak sürer.', ['Saat, sayaç'], []),
  max7219: module([['Matris', '8×8 LED'], ['Arayüz', 'SPI benzeri (DIN, CS, CLK)'], ['Zincirleme', 'Var']], { VCC: 'Besleme', GND: 'Toprak', DIN: 'Veri', CS: 'Seçim (yükle)', CLK: 'Saat' }, 'Satırları çoklayarak 64 LED’i 3 kabloyla sürer.', ['Kayan yazı'], []),
  mpu6050: module([['İvme', '±2 … ±16 g'], ['Jiroskop', '±250 … ±2000 °/s'], ['Arayüz', 'I2C (0x68)']], { VCC: 'Besleme', GND: 'Toprak', SCL: 'I2C saat', SDA: 'I2C veri' }, 'MEMS ivmeölçer ve jiroskop; yerçekimi yönünden eğim açıları hesaplanır.', ['Su terazisi, denge robotu'], []),
  hc05: module([['Protokol', 'Bluetooth 2.0 SPP'], ['Menzil', '~10 m'], ['Baud', '9600 (varsayılan)'], ['Mantık', '3,3 V (RX’e bölücü)']], { STATE: 'Bağlantı durumu', RXD: 'Veri girişi (3,3 V!)', TXD: 'Veri çıkışı', GND: 'Toprak', VCC: '5 V', EN: 'AT modu' }, 'Seri port verisini kablosuz Bluetooth bağlantısına taşır.', ['Telefondan kontrol'], ['Arduino TX → HC-05 RX arasına 1k/2k bölücü koy.']),
  bargraph: module([['LED', '10'], ['Vf', '~2 V'], ['Akım', '20 mA/LED']], { 'A1–A10': 'Anotlar', 'K1–K10': 'Katotlar' }, 'Tek pakette 10 bağımsız LED.', ['Seviye göstergesi, yürüyen ışık (Ders 6.3)'], ['Her LED’e seri direnç.']),
});

/** Kart bilgi kartı: pin haritasından otomatik. */
export function boardSheet(type) {
  const spec = BOARDS[type];
  if (!spec) return null;
  const gpio = spec.pins.filter((p) => p.kind === 'gpio');
  const pins = {};
  for (const p of spec.pins) {
    const d = { gnd: 'Toprak', '5v': '5 V çıkış', '3v3': '3,3 V çıkış', vin: 'Harici giriş (7–12 V)', vsys: 'Sistem beslemesi', nc: 'Bağlantı yok / özel' }[p.kind] || `GPIO ${p.gpio}${p.pwm ? ' · PWM' : ''}${p.analog != null ? ` · ADC${p.analog}` : ''}`;
    pins[p.name] = d;
  }
  return {
    specs: [
      ['Mantık gerilimi', `${spec.vcc} V`],
      ['Dijital G/Ç', `${gpio.length}`],
      ['PWM pinleri', spec.pwmPins === 'all' ? 'Tüm GPIO pinleri' : Array.isArray(spec.pwmPins) ? spec.pwmPins.join(', ') : '—'],
      ['ADC', spec.adcBits ? `${spec.adcBits} bit` : 'Yok'],
      ['Pin başına akım', `${(spec.maxPinCurrent || 0.02) * 1000} mA (en çok)`],
      ['Programlama', spec.lang === 'c' ? 'Arduino C/C++' : 'Python / MicroPython'],
    ],
    pins,
    principle: 'Karttaki mikrodenetleyici yüklenen programı satır satır çalıştırır. Pinler programla çıkış (HIGH/LOW, PWM) ya da giriş (dijital okuma, ADC ile analog okuma) olarak ayarlanır. 5V/3V3 pinleri küçük devreleri besleyebilir; GND tüm devrenin ortak referansıdır.',
    usage: ['Kartı seç → Kodu düzenle', 'Seviye 6 dersleri'],
    cautions: [`Pin başına ${(spec.maxPinCurrent || 0.02) * 1000} mA’i aşma; LED’lere seri direnç kullan.`, spec.vcc < 5 ? '3,3 V mantık: 5 V sinyal verme.' : 'Motor/röle gibi yükleri doğrudan pinden sürme.'],
  };
}

export function datasheetOf(type) {
  return DATASHEETS[type] || boardSheet(type) || null;
}
