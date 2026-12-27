// Föy partisi prj-s: anahtarlamalı güç kaynağı entegreleri (biçim: index.js).
// UC3843 ve TL494 projelerinin tam föyü META[ad].report içindedir (presets-smps.js).
// "Simülasyon" sütunu tests/presets-smps.test.js içinde yeniden ölçülür.
import { NAMES, LMB, MCI, SIM_SMPS, fmt } from '../presets-smps.js';

const { lm, mc } = SIM_SMPS;
const D24 = (LMB.Vo + LMB.rL + LMB.VF) / (24 - LMB.Vsat + LMB.VF);
const P7805 = (12 - 5) * 1;
const etaMc = ((MCI.Vg - MCI.Vsat - 0.15) / MCI.Vg) * (MCI.Vo / (MCI.Vo + MCI.VF));

export default {
  [NAMES.lm]: {
    aim: 'LM2575 düşürücü regülatörle 12 V’tan 5 V / 1 A üretmek; görev oranını, bobin akımını ve verimi ölçüp lineer regülatörle karşılaştırmak.',
    safety: [
      'D1’in yönüne dikkat et: katot (çizgili uç) entegrenin OUT ucuna bakar. Ters takılırsa entegre ilk darbede kısa devre olur.',
      'Yük direnci 5 W harcar ve gerçek devrede çok ısınır; 10 W’lık tel sargılı direnç kullan, dokunma.',
    ],
    theory: [
      'İçteki transistör açıkken bobine V_g − V_doyma − V_o düşer ve akım yükselir; kapanınca akım D1 üzerinden döner ve azalır. Çıkış, OUT ucundaki kare dalganın ortalamasıdır.',
      'Görev oranı: D = (V_o + V_F)/(V_g − V_doyma + V_F). İdeal durumda D = V_o/V_g’dir.',
      'Bobin akımı dalgalanması: ΔI_L = (V_g − V_doyma − V_o)·D/(f·L). Frekans içeride 52 kHz’e sabittir.',
      'Giriş akımı yalnız anahtar açıkken akar; ortalaması I_g ≈ D·I_o. Bu yüzden 12 V’tan çekilen akım yükün yarısından azdır.',
      'Lineer regülatör aynı işi yapsaydı giriş akımı da 1 A olur ve (12 − 5) V × 1 A = 7 W ısıya giderdi.',
    ],
    design: [
      ['Büyüklük', 'Değer', 'Nasıl seçildi'],
      ['L1', '330 µH / 1,5 A', `ΔI_L = ${fmt(LMB.dI, 2)} A: yük akımının ≈ %${fmt(LMB.dI * 100, 0)}’si`],
      ['D1', '1N5819 (Schottky)', 'Hızlı ve düşük düşümlü; 1N4007 bu hızda kapanamaz'],
      ['C_o', '330 µF / 16 V', `Dalgalanma ΔI_L/(8·f·C) ≈ ${fmt((LMB.dI / (8 * LMB.f * LMB.C)) * 1000, 1)} mV + ΔI_L·ESR (gerçekte ESR baskın)`],
      ['C_g', '100 µF / 50 V', 'Girişteki darbeli akımı yakından karşılar'],
    ],
    procedure: [
      'Projeyi başlat. Entegre “Ayrıntılı” benzetimde açılır: her darbe hesaplandığı için zaman yavaş akar.',
      'V_o’nun 5 V’a oturmasını bekle; I_o’nun ≈ 1 A olduğunu gör.',
      'Osiloskopta CH1’deki (OUT ucu, 5 V/bölme, 10 µs/bölme) kare dalganın periyodunu ve HIGH süresini oku; D’yi hesapla.',
      'I_g ampermetresini oku: akım darbelidir, alet gerçekteki gibi ortalamasını gösterir. Verimi η = V_o·I_o/(V_g·I_g) ile bul. (Darbelerin kendisini Araçlar → Mühendislik analizi → Geçici hal’de görebilirsin.)',
      'Güç kaynağını 24 V yap; D’nin yarıya indiğini, V_o’nun değişmediğini gözle.',
      'Kaynağı 12 V’a al, R_yük’ü 50 Ω yap ve verimi yeniden hesapla.',
      'Entegrenin özelliklerinden benzetimi “Hızlı” yap: zaman gerçek hızda akar, V_o aynı kalır, ama OUT ucunda darbeler yerine ortalama görülür.',
    ],
    expected: [
      ['Ölçüm', 'Kuram', 'Simülasyon'],
      ['V_o', '5,00 V', `${fmt(lm.vo, 2)} V`],
      ['Görev oranı D', `%${fmt(LMB.D * 100, 1)}`, `%${fmt(lm.D, 1)}`],
      ['Bobin akımı dalgalanması ΔI_L', `${fmt(LMB.dI, 3)} A`, `${fmt(lm.dI, 3)} A`],
      ['Ortalama giriş akımı I_g', `${fmt(LMB.Pin / LMB.Vg, 3)} A`, `${fmt(lm.ig, 3)} A`],
      ['Verim (1 A yükte)', `%${fmt(LMB.eta * 100, 0)}`, `%${fmt(lm.eta, 0)}`],
      ['Görev oranı D (V_g = 24 V)', `%${fmt(D24 * 100, 1)}`, `%${fmt(lm.d24, 1)}`],
    ],
    errors: [
      'FB boşta kalır → entegre “çıkış düşük” sanıp görev oranını en üste çıkarır, çıkış ≈ 11 V olur ve yük yanar → FB’yi C_o’nun + ucuna bağla.',
      'ON/OFF boşta ya da VIN’de bırakılır → entegre kapalıdır, çıkış 0 V → ON/OFF’u GND’ye bağla.',
      'D1 yerine 1N4007 takılır → diyot kapanırken geri akım geçer, entegre ve diyot ısınır → Schottky ya da çok hızlı diyot kullan. (Simülatör bu kaybı göstermez.)',
      'Bobin olarak ince telli 10 µH takılır → dalgalanma birkaç ampere çıkar, bobin doyar → en az 100 µH ve tepe akımından büyük anma akımı.',
    ],
    questions: [
      'Giriş akımı neden çıkış akımından küçük? Bu, enerjinin korunumuna aykırı mı?',
      'Yük 0,1 A’e inince verim neden düşer?',
      'Aynı 5 V / 1 A’i 7805 ile üretseydin kaç watt ısınırdı ve verim ne olurdu?',
      'V_g 24 V olunca bobin akımı dalgalanması artar mı, azalır mı? Hesapla.',
      'LM2596 (150 kHz) kullanılsa aynı dalgalanma için bobin ne kadar küçülür?',
    ],
    answers: [
      `Hayır. Korunan akım değil güçtür: 12 V × ${fmt(lm.ig, 2)} A ≈ ${fmt(12 * lm.ig, 1)} W girer, 5 V × 1 A = 5 W çıkar, fark ısıdır. Bobin, enerjiyi yüksek gerilim–düşük akımdan düşük gerilim–yüksek akıma aktarır.`,
      `Entegrenin kendi çektiği ≈ 5 mA × 12 V = 60 mW yükten bağımsızdır. 5 W’ın yanında önemsizken 0,5 W’ın yanında %12’dir; ölçülen verim %${fmt(lm.eta, 0)}’dan %${fmt(lm.etaL, 0)}’e iner.`,
      `(12 − 5) V × 1 A = ${fmt(P7805, 0)} W ısınır, verim en çok 5/12 ≈ %42 olur. LM2575’te toplam kayıp ≈ ${fmt(12 * lm.ig - 5, 1)} W’tır.`,
      `Artar: ΔI_L = (24 − 0,9 − 5)·${fmt(D24, 3)}/(52 kHz·330 µH) ≈ ${fmt(((24 - 0.9 - 5) * D24) / (52000 * 330e-6), 2)} A. D yarıya iner, ama bobine düşen gerilim üç katına çıkar.`,
      'ΔI_L, f·L çarpımıyla ters orantılıdır: 330 µH × 52/150 ≈ 114 µH yeter. Karşılığında anahtarlama kaybı artar.',
    ],
    extend: [
      'Entegreyi “Ayarlı (ADJ)” türe çevirip R1 = 1,2 kΩ ve R2 = 7,5 kΩ ile 9 V üret.',
      'ON/OFF ucunu bir Arduino pinine bağla: HIGH iken çıkışın kapandığını göster (uyku kipinde besleme kesme).',
      'Çıkışa ikinci bir LC süzgeç (10 µH + 100 µF) ekleyip dalgalanmayı karşılaştır.',
    ],
  },

  [NAMES.mc]: {
    aim: 'MC34063A’yı ters çeviren düzende kurup 5 V’tan −12 V üretmek; tepe akımı sınırını, darbe atlamayı ve verimi ölçmek.',
    safety: [
      'Entegrenin GND ucu bu düzende toprağa değil −12 V hattına bağlıdır; VCC ile GND arasında 17 V bulunur. Metal gövdeli ölçü ucuyla toprağa değdirme.',
      'C_o’nun + ucu toprağa, − ucu eksi hatta bakar. Ters takılan elektrolitik kondansatör şişer ve patlayabilir.',
    ],
    theory: [
      'Anahtar açıkken L1’e +5 V düşer ve akım toprağa akar. Anahtar kapanınca bobin akımını sürdürmek ister; üst ucunun gerilimi toprağın altına iner ve D1 üzerinden C_o’yu eksi yönde doldurur.',
      'Süre oranı: t_açık/t_kapalı = (|V_o| + V_F)/(V_g − V_doyma).',
      'C_T açık kalma süresini belirler: t_açık = C_T/(4·10⁻⁵). Denetim PWM değildir; çıkış yeterliyse darbe tümüyle atlanır.',
      'R_SC üzerindeki gerilim 0,3 V’a varınca darbe erken biter: I_tepe = 0,3 V/R_SC.',
      '|V_o| = 1,25 V·(1 + R2/R1). Referans, entegrenin GND ucuna (−12 V hattına) göre ölçülür; bölücünün üst ucu bu yüzden topraktadır.',
    ],
    design: [
      ['Büyüklük', 'Değer', 'Nasıl seçildi'],
      ['R1, R2', '1,2 kΩ, 10,4 kΩ (10 kΩ + 390 Ω)', `1,25·(1 + 10,4/1,2) = ${fmt(MCI.Vo, 1)} V`],
      ['C_T', '1,5 nF', `t_açık ≈ ${fmt(MCI.ton * 1e6, 1)} µs`],
      ['R_SC', '0,24 Ω', `I_tepe = 0,3/0,24 = ${fmt(MCI.Ipk, 2)} A (entegrenin sınırı 1,5 A)`],
      ['Gereken tepe akımı', `${fmt(MCI.IpkNeed, 2)} A`, '2·I_o·(t_açık/t_kapalı + 1); sınırın çok altında, pay var'],
      ['L1', '88 µH / 1,5 A', `Akım sınıra ≈ ${fmt((MCI.L * MCI.Ipk * 1e6) / (MCI.Vg - MCI.Vsat), 0)} µs’de varır`],
    ],
    procedure: [
      'Projeyi başlat; V_o’nun −12 V’a inmesini bekle (yavaş çekimde birkaç saniye).',
      'Osiloskopta CH1’de L1’in üst ucunu gözle: anahtar açıkken ≈ +4 V, kapalıyken ≈ −12,5 V, bobin boşalınca 0 V’a döner (kesintili iletim).',
      'Darbe kümelerini izle: bazı periyotlarda darbe hiç yoktur. Bu, kapılı osilatörün darbe atlamasıdır.',
      'Mühendislik analizi → Geçici hal’de L1 akımını seç ve en büyük değerini oku; 0,3 V/R_SC ile karşılaştır.',
      'I_g ampermetresinin gösterdiği ortalama akımdan verimi hesapla.',
      'R_yük’ü 1,2 kΩ yap (10 mA): V_o’nun değişmediğini, darbelerin seyrekleştiğini ve verimin düştüğünü gözle.',
    ],
    expected: [
      ['Ölçüm', 'Kuram', 'Simülasyon'],
      ['V_o', `−${fmt(MCI.Vo, 1)} V`, `${fmt(mc.vo, 1)} V`],
      ['Bobin tepe akımı', `${fmt(MCI.Ipk, 2)} A`, `${fmt(mc.ipk, 2)} A`],
      ['Verim (50 mA)', `en çok %${fmt(etaMc * 100, 0)}`, `%${fmt(mc.eta, 0)}`],
      ['Verim (10 mA)', 'daha düşük', `%${fmt(mc.etaL, 0)}`],
      ['Çıkış dalgalanması (tepe-tepe)', 'darbe atlama yüzünden büyük', `${fmt(mc.dv, 0)} mV`],
    ],
    errors: [
      'Entegrenin GND ucu alışkanlıkla toprağa bağlanır → geri besleme eksi gerilimi göremez, çıkış denetimsiz büyür → GND ucu C_o’nun − ucuna gitmeli.',
      'C_o alışılmış yönde takılır (+ uç eksi hatta) → ters gerilimle bozulur → + uç toprağa.',
      'R_SC unutulup IPK doğrudan VCC’ye bağlanır → akım sınırı çalışmaz, bobin doyunca anahtar 1,5 A’i aşar ve yanar.',
      'DRC boşta kalır → anahtar transistörü sürülemez, çıkış 0 V → DRC’yi SWC’ye bağla.',
    ],
    questions: [
      '5 V’luk girişte verim neden %70 dolayında kalır?',
      'Bu devrede çıkış akımı en çok ne kadar olabilir? Tepe akımı bağıntısından hesapla.',
      'Bobin akımı neden her periyotta sıfıra iner?',
      'Aynı entegreyle +12 V üretmek için hangi parçaların yeri değişir?',
    ],
    answers: [
      `Darlington anahtarda ≈ 1 V, R_SC’de ortalama ≈ 0,15 V kaybolur: 5 V’un yalnız ≈ 3,85 V’u bobine ulaşır. Diyotla birlikte üst sınır ≈ %${fmt(etaMc * 100, 0)}’tir; entegrenin kendi akımı bunu %${fmt(mc.eta, 0)}’a indirir.`,
      `I_o = I_tepe/(2·(t_açık/t_kapalı + 1)) = 1,25/(2·${fmt(MCI.ratio + 1, 2)}) ≈ ${fmt((MCI.Ipk / (2 * (MCI.ratio + 1))) * 1000, 0)} mA. Pay bırakmak için 100 mA’in üstüne çıkılmamalı.`,
      'L1 küçük (88 µH) ve yük hafiftir: anahtar kapanınca bobin −12,5 V’la çok hızlı boşalır (1,25 A·88 µH/12,5 V ≈ 9 µs), kapalı süre bitmeden akım sıfırlanır. Diyot kapandıktan sonra L1’in üst ucu 0 V’a döner.',
      'Yükseltici düzende L1, R_SC ile SWC arasına; D1, SWC’den çıkışa; SWE ve entegrenin GND’si toprağa bağlanır. C_o’nun yönü düzelir, bölücünün üst ucu +12 V’a gider.',
    ],
    extend: [
      'Aynı 5 V’tan ikinci bir MC34063A ile +12 V üret ve ±12 V’la beslenen bir LM741 yükselteci kur.',
      'Çıkışa 100 µH + 100 µF süzgeç ekleyip dalgalanmayı yeniden ölç.',
      'C_T’yi 470 pF yapıp frekansın ve dalgalanmanın nasıl değiştiğini incele.',
    ],
  },
};
