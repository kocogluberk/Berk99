// Elektronik sözlüğü ve formül kartları.
// Terim: { id, tr, en, def, unit?, formula?, example?, lesson?, alias?: [kök...], see?: [id...], auto?: false }
// alias: ders metinlerinde otomatik bağlantı için kökler (Türkçe ekler kökten sonra gelebilir).

export const TERMS = [
  // --------------------------------------------------------------- temel büyüklükler
  { id: 'akim', tr: 'Akım', en: 'Current', unit: 'amper (A)', alias: ['akım'], def: 'Bir iletkenden birim zamanda geçen elektrik yükü miktarı. Su benzetmesinde borudan saniyede geçen su miktarıdır.', formula: 'I = Q / t', example: 'Bir LED tipik olarak 10–20 mA akımla yanar.', lesson: 'l1-elektrik', see: ['gerilim', 'direnc', 'ampermetre'] },
  { id: 'gerilim', tr: 'Gerilim (voltaj)', en: 'Voltage', unit: 'volt (V)', alias: ['gerilim', 'voltaj', 'potansiyel fark'], def: 'İki nokta arasındaki elektriksel potansiyel farkı; yükleri iten “basınç”. Her zaman iki nokta arasında ölçülür.', formula: 'V = W / Q', example: 'AA pil 1,5 V, USB 5 V verir.', lesson: 'l1-elektrik', see: ['akim', 'toprak', 'voltmetre'] },
  { id: 'direnc', tr: 'Direnç', en: 'Resistance / resistor', unit: 'ohm (Ω)', alias: ['direnç', 'rezistans'], def: 'Akıma karşı gösterilen zorluk; ya da bu amaçla üretilmiş iki uçlu parça. Direnç akımı sınırlar ve enerjiyi ısıya çevirir.', formula: 'R = V / I', example: '330 Ω direnç 5 V’ta ≈15 mA geçirir.', lesson: 'l2-ohm', see: ['ohm-yasasi', 'renk-kodu', 'guc'] },
  { id: 'guc', tr: 'Güç', en: 'Power', unit: 'watt (W)', alias: ['güç', 'watt'], def: 'Birim zamanda harcanan ya da aktarılan enerji. Dirençlerde ısıya dönüşür; parçanın anma gücü aşılırsa yanar.', formula: 'P = V · I = I² · R = V² / R', example: '9 V’ta 330 Ω direnç 0,245 W harcar: ¼ W direnç sınırdadır.', lesson: 'l2-guc', see: ['anma-gucu', 'enerji'] },
  { id: 'enerji', tr: 'Enerji', en: 'Energy', unit: 'joule (J), Wh', alias: ['enerji'], def: 'İş yapabilme yeteneği. Elektrikte güç × zamandır; faturalar kWh ile ölçer.', formula: 'E = P · t', example: '10 W lamba 5 saatte 50 Wh harcar.', lesson: 'l2-guc' },
  { id: 'yuk', tr: 'Elektrik yükü', en: 'Charge', unit: 'coulomb (C)', alias: ['elektrik yükü'], def: 'Elektronların ve protonların temel özelliği. 1 C ≈ 6,24 × 10¹⁸ elektron.', formula: 'Q = I · t', lesson: 'l1-elektrik' },
  { id: 'frekans', tr: 'Frekans', en: 'Frequency', unit: 'hertz (Hz)', alias: ['frekans'], def: 'Periyodik bir olayın saniyedeki tekrar sayısı. Şebeke 50 Hz’dir.', formula: 'f = 1 / T', example: '1 ms periyot → 1 kHz.', lesson: 'l5-ac', see: ['periyot'] },
  { id: 'periyot', tr: 'Periyot', en: 'Period', unit: 'saniye (s)', alias: ['periyot'], def: 'Bir tam dalganın sürdüğü zaman.', formula: 'T = 1 / f', lesson: 'l5-ac', see: ['frekans'] },
  { id: 'empedans', tr: 'Empedans', en: 'Impedance', unit: 'ohm (Ω)', alias: ['empedans'], def: 'AC devrelerde direncin genelleşmiş hali: frekansa bağlı direnç + reaktans.', formula: 'X_C = 1 / (2πfC),  X_L = 2πfL', lesson: 'l5-filtre' },
  { id: 'kapasite', tr: 'Kapasitans', en: 'Capacitance', unit: 'farad (F)', alias: ['kapasitans', 'sığa'], def: 'Bir kondansatörün volt başına depolayabildiği yük.', formula: 'C = Q / V', example: '100 µF, 5 V’ta 0,5 mC yük tutar.', lesson: 'l3-kondansator', see: ['kondansator'] },
  { id: 'enduktans', tr: 'Endüktans', en: 'Inductance', unit: 'henry (H)', alias: ['endüktans'], def: 'Bir bobinin akım değişimine karşı koyma özelliği; enerjiyi manyetik alanda depolar.', formula: 'V = L · dI/dt', lesson: 'l3-bobin', see: ['bobin'] },

  // --------------------------------------------------------------- yasalar ve kavramlar
  { id: 'ohm-yasasi', tr: 'Ohm yasası', en: "Ohm's law", alias: ['ohm yasa'], def: 'Bir dirençteki gerilim, akım ile direncin çarpımına eşittir. Elektroniğin en temel bağıntısı.', formula: 'V = I · R', example: '9 V / 450 Ω = 20 mA.', lesson: 'l2-ohm', see: ['akim', 'gerilim', 'direnc'] },
  { id: 'kirchhoff-akim', tr: 'Kirchhoff akım yasası (KAY)', en: "Kirchhoff's current law", alias: ['kirchhoff akım', 'kay'], auto: false, def: 'Bir düğüme giren akımların toplamı çıkan akımların toplamına eşittir (yük birikmez).', formula: 'Σ I_giren = Σ I_çıkan', lesson: 'l2-kirchhoff', see: ['dugum', 'kirchhoff-gerilim'] },
  { id: 'kirchhoff-gerilim', tr: 'Kirchhoff gerilim yasası (KGY)', en: "Kirchhoff's voltage law", alias: ['kirchhoff gerilim', 'kgy'], auto: false, def: 'Kapalı bir çevre boyunca gerilim yükselmeleri ve düşümlerinin toplamı sıfırdır.', formula: 'Σ V = 0', lesson: 'l2-kirchhoff', see: ['kirchhoff-akim'] },
  { id: 'kirchhoff', tr: 'Kirchhoff yasaları', en: "Kirchhoff's laws", alias: ['kirchhoff'], def: 'Devre çözümünün iki temel kuralı: düğümde akımlar dengelenir (KAY), çevrede gerilimler dengelenir (KGY).', lesson: 'l2-kirchhoff', see: ['kirchhoff-akim', 'kirchhoff-gerilim'] },
  { id: 'dugum', tr: 'Düğüm', en: 'Node', alias: ['düğüm'], def: 'İki ya da daha fazla parçanın birleştiği, aynı gerilimdeki bağlantı noktası. Aynı kabloyla bağlı tüm noktalar tek düğümdür.', lesson: 'l2-kirchhoff' },
  { id: 'seri', tr: 'Seri bağlantı', en: 'Series connection', alias: ['seri bağ', 'seri devre'], def: 'Parçaların uç uca, tek yol oluşturacak şekilde bağlanması. Hepsinden aynı akım geçer, gerilim paylaşılır.', formula: 'R_eş = R1 + R2 + …', lesson: 'l2-seri', see: ['paralel'] },
  { id: 'paralel', tr: 'Paralel bağlantı', en: 'Parallel connection', alias: ['paralel'], def: 'Parçaların aynı iki düğüm arasına bağlanması. Hepsinde aynı gerilim olur, akım paylaşılır.', formula: '1/R_eş = 1/R1 + 1/R2 + …', lesson: 'l2-paralel', see: ['seri'] },
  { id: 'gerilim-bolucu', tr: 'Gerilim bölücü', en: 'Voltage divider', alias: ['gerilim bölücü', 'bölücü'], def: 'Seri iki dirençle bir gerilimin istenen oranda bir kısmını elde etme yöntemi.', formula: 'V_çıkış = V_giriş · R2 / (R1 + R2)', example: '9 V, 10 k + 4,7 k → 2,88 V.', lesson: 'l2-bolucu', see: ['potansiyometre'] },
  { id: 'kisa-devre', tr: 'Kısa devre', en: 'Short circuit', alias: ['kısa devre'], def: 'Kaynağın iki ucunun neredeyse sıfır dirençle birbirine bağlanması. Çok büyük akım akar; pil ısınır, kablolar yanabilir.', lesson: 'l1-kisadevre', see: ['acik-devre', 'sigorta'] },
  { id: 'acik-devre', tr: 'Açık devre', en: 'Open circuit', alias: ['açık devre'], def: 'Akımın yolunun bir yerde kesik olması; akım akmaz. Açık bir anahtar ya da kopuk kablo.', lesson: 'l1-kisadevre', see: ['kisa-devre'] },
  { id: 'kapali-devre', tr: 'Kapalı devre', en: 'Closed circuit', alias: ['kapalı devre'], def: 'Kaynaktan çıkıp yük üzerinden kaynağa geri dönen kesintisiz yol; akım akar.', lesson: 'l1-elektrik' },
  { id: 'toprak', tr: 'Toprak (GND)', en: 'Ground', alias: ['toprak', 'gnd', 'şase'], def: 'Devrede gerilimlerin ölçüldüğü 0 V referans noktası. Genelde kaynağın eksi ucu.', lesson: 'l1-elektrik' },
  { id: 'esdeger-direnc', tr: 'Eşdeğer direnç', en: 'Equivalent resistance', alias: ['eşdeğer direnç'], def: 'Bir direnç grubunun yerine konabilecek tek direncin değeri.', lesson: 'l2-seri' },
  { id: 'dc', tr: 'Doğru akım (DC)', en: 'Direct current', alias: ['doğru akım'], def: 'Yönü ve (çoğunlukla) değeri sabit akım. Piller ve adaptörler DC verir.', lesson: 'l1-elektrik', see: ['ac'] },
  { id: 'ac', tr: 'Alternatif akım (AC)', en: 'Alternating current', alias: ['alternatif akım'], def: 'Yönü periyodik olarak değişen akım. Şebeke 230 V, 50 Hz sinüs AC’dir.', lesson: 'l5-ac', see: ['rms', 'frekans'] },
  { id: 'rms', tr: 'Etkin değer (RMS)', en: 'RMS value', alias: ['rms', 'etkin değer'], def: 'Bir AC geriliminin aynı ısıyı üreten DC eşdeğeri. Sinüste tepe değerin 0,707 katı.', formula: 'V_rms = V_tepe / √2', example: '230 V_rms → 325 V tepe.', lesson: 'l5-ac' },
  { id: 'tepe', tr: 'Tepe değeri', en: 'Peak value', alias: ['tepe değer', 'tepeden tepeye'], def: 'Dalganın ulaştığı en yüksek değer; tepeden tepeye (Vpp) ise en yüksek ile en düşük arasındaki fark.', formula: 'Vpp = 2 · V_tepe', lesson: 'l5-osiloskop' },
  { id: 'zaman-sabiti', tr: 'Zaman sabiti (τ)', en: 'Time constant', alias: ['zaman sabit'], def: 'RC devresinin dolma/boşalma hızını belirleyen süre. 1τ’da %63, 5τ’da ≈%99 dolar.', formula: 'τ = R · C', example: '10 kΩ × 100 µF = 1 s.', lesson: 'l3-kondansator' },
  { id: 'kesim-frekansi', tr: 'Kesim frekansı', en: 'Cutoff frequency', alias: ['kesim frekans'], def: 'Bir filtrenin çıkışının girişin %70,7’sine (−3 dB) düştüğü frekans.', formula: 'f_c = 1 / (2π · R · C)', lesson: 'l5-filtre', see: ['filtre'] },
  { id: 'filtre', tr: 'Filtre', en: 'Filter', alias: ['filtre'], def: 'Belirli frekansları geçirip diğerlerini zayıflatan devre (alçak geçiren, yüksek geçiren…).', lesson: 'l5-filtre', see: ['kesim-frekansi'] },
  { id: 'kazanc', tr: 'Kazanç', en: 'Gain', alias: ['kazanç'], def: 'Çıkış sinyalinin girişe oranı. Transistörde β = Ic / Ib; op-amp’ta V_çıkış / V_giriş.', formula: 'A = V_çıkış / V_giriş', lesson: 'l4-kazanc', see: ['beta'] },
  { id: 'verim', tr: 'Verim', en: 'Efficiency', alias: ['verim'], def: 'Faydalı çıkış gücünün harcanan giriş gücüne oranı.', formula: 'η = P_çıkış / P_giriş', lesson: 'l4-regulator' },
  { id: 'anma-gucu', tr: 'Anma gücü', en: 'Power rating', alias: ['anma güc'], def: 'Bir parçanın ısınıp bozulmadan sürekli harcayabileceği en büyük güç.', example: 'Çoğu breadboard direnci ¼ W’tır.', lesson: 'l2-guc' },
  { id: 'tolerans', tr: 'Tolerans', en: 'Tolerance', alias: ['tolerans'], def: 'Bir parçanın gerçek değerinin etiket değerinden en fazla ne kadar sapabileceği (ör. ±%5).', lesson: 'l1-direnc' },
  { id: 'renk-kodu', tr: 'Renk kodu', en: 'Color code', alias: ['renk kod'], def: 'Direnç değerinin renkli bantlarla yazılması. 4 bantta: 2 hane, çarpan, tolerans.', example: 'Sarı-mor-kırmızı-altın = 4,7 kΩ ±%5.', lesson: 'l1-direnc', see: ['direnc'] },

  // --------------------------------------------------------------- parçalar
  { id: 'pil', tr: 'Pil / batarya', en: 'Battery', alias: ['pil', 'batarya'], def: 'Kimyasal enerjiyi elektriğe çeviren kaynak. Kapasitesi mAh ile verilir; iç direnci yük altında gerilimi düşürür.', lesson: 'l1-pil', see: ['kapasite-mah', 'ic-direnc'] },
  { id: 'kapasite-mah', tr: 'Pil kapasitesi (mAh)', en: 'Battery capacity', alias: ['mah'], def: 'Pilin verebileceği toplam yük. 2000 mAh ≈ 100 mA’de 20 saat.', formula: 't ≈ kapasite / akım', lesson: 'l1-pil' },
  { id: 'ic-direnc', tr: 'İç direnç', en: 'Internal resistance', alias: ['iç direnç'], def: 'Bir kaynağın içindeki direnç; çekilen akım arttıkça uç gerilimi düşer.', formula: 'V_uç = E − I · r', lesson: 'l1-pil' },
  { id: 'potansiyometre', tr: 'Potansiyometre', en: 'Potentiometer', alias: ['potansiyometre', 'trimpot'], def: 'Orta ucu kaydırılabilen ayarlı direnç; ayarlı gerilim bölücü olarak kullanılır.', lesson: 'l2-bolucu', see: ['gerilim-bolucu'] },
  { id: 'kondansator', tr: 'Kondansatör', en: 'Capacitor', alias: ['kondansatör', 'kapasitör'], def: 'İki iletken levha arasında yalıtkan olan, elektrik yükü depolayan parça. DC’yi bloklar, AC’yi geçirir.', formula: 'Q = C · V', lesson: 'l3-kondansator', see: ['elektrolitik', 'kapasite', 'zaman-sabiti'] },
  { id: 'elektrolitik', tr: 'Elektrolitik kondansatör', en: 'Electrolytic capacitor', alias: ['elektrolitik'], def: 'Büyük kapasiteli, kutuplu kondansatör. Ters bağlanırsa ya da anma gerilimi aşılırsa patlayabilir.', lesson: 'l3-kondansator' },
  { id: 'bobin', tr: 'Bobin (indüktör)', en: 'Inductor', alias: ['bobin', 'indüktör'], def: 'Tel sarımından oluşan, enerjiyi manyetik alanda depolayan parça. Akımın ani değişmesine karşı koyar.', lesson: 'l3-bobin', see: ['enduktans', 'trafo'] },
  { id: 'diyot', tr: 'Diyot', en: 'Diode', alias: ['diyot'], def: 'Akımı yalnızca anottan katoda geçiren yarı iletken. İletimde ≈0,6–0,7 V düşer.', lesson: 'l3-diyot', see: ['led', 'zener', 'dogrultma'] },
  { id: 'led', tr: 'LED', en: 'LED', alias: ['led'], def: 'Işık yayan diyot. Rengine göre 1,8–3,3 V eşik gerilimi vardır; mutlaka seri direnç ile akımı sınırlanmalı.', formula: 'R = (V_kaynak − V_f) / I', lesson: 'l3-led', see: ['diyot', 'esik-gerilimi'] },
  { id: 'esik-gerilimi', tr: 'Eşik (ileri) gerilimi', en: 'Forward voltage', alias: ['eşik gerilim', 'ileri gerilim'], def: 'Diyot ya da LED’in iletime geçmesi için gereken yaklaşık gerilim (V_f).', example: 'Kırmızı LED ≈1,9 V, mavi ≈3,1 V.', lesson: 'l3-led' },
  { id: 'anot', tr: 'Anot / katot', en: 'Anode / cathode', alias: ['anot', 'katot'], def: 'Diyotun artı (anot) ve eksi (katot) uçları. LED’de uzun bacak anot, kesik kenar katottur.', lesson: 'l3-diyot' },
  { id: 'zener', tr: 'Zener diyot', en: 'Zener diode', alias: ['zener'], def: 'Ters yönde belirli bir gerilimde (ör. 5,1 V) iletime geçen diyot; basit gerilim sabitleyici.', lesson: 'l3-diyot' },
  { id: 'transistor', tr: 'Transistör', en: 'Transistor', alias: ['transistör'], def: 'Küçük bir akım ya da gerilimle büyük bir akımı kontrol eden yarı iletken: anahtar ve yükselteç.', lesson: 'l4-transistor-anahtar', see: ['bjt', 'mosfet'] },
  { id: 'bjt', tr: 'BJT (NPN / PNP)', en: 'Bipolar junction transistor', alias: ['bjt', 'npn', 'pnp'], def: 'Baz akımıyla kollektör akımını kontrol eden transistör. Uçları: kollektör (C), baz (B), emiter (E).', formula: 'Ic = β · Ib', lesson: 'l4-transistor-anahtar', see: ['beta', 'doyum', 'kesim'] },
  { id: 'beta', tr: 'Akım kazancı (β, hFE)', en: 'Current gain', alias: ['hfe'], def: 'BJT’de kollektör akımının baz akımına oranı; tipik 100–300.', formula: 'β = Ic / Ib', lesson: 'l4-kazanc' },
  { id: 'doyum', tr: 'Doyum', en: 'Saturation', alias: ['doyum'], def: 'Transistörün tamamen açık olduğu durum: Vce ≈ 0,2 V, akımı artık yük belirler. Anahtar olarak kullanımda istenir.', lesson: 'l4-transistor-anahtar', see: ['kesim'] },
  { id: 'kesim', tr: 'Kesim', en: 'Cut-off', alias: ['kesim'], def: 'Transistörün kapalı olduğu durum: baz akımı yok, kollektör akımı ≈ 0.', lesson: 'l4-transistor-anahtar' },
  { id: 'mosfet', tr: 'MOSFET', en: 'MOSFET', alias: ['mosfet'], def: 'Kapı (gate) gerilimiyle sürülen transistör. Kapıdan neredeyse akım çekmez; motor ve güç anahtarlamada kullanılır.', lesson: 'l4-motor', see: ['esik-vth'] },
  { id: 'esik-vth', tr: 'Eşik gerilimi (Vth)', en: 'Threshold voltage', alias: ['vth'], def: 'MOSFET’in iletime başladığı kapı–kaynak gerilimi. “Logic-level” MOSFET’ler 5 V ile tam açılır.', lesson: 'l4-motor' },
  { id: 'darlington', tr: 'Darlington', en: 'Darlington pair', alias: ['darlington'], def: 'İki transistörün art arda bağlanmasıyla çok yüksek akım kazancı (β1·β2) elde edilen yapı (ör. TIP120).', lesson: 'l4-motor' },
  { id: 'flyback', tr: 'Serbest geçiş (flyback) diyotu', en: 'Flyback diode', alias: ['flyback', 'serbest geçiş'], def: 'Motor/röle bobinine ters paralel bağlanan diyot; kesilme anındaki yüksek gerilim darbesini söndürür.', lesson: 'l4-motor' },
  { id: 'role', tr: 'Röle', en: 'Relay', alias: ['röle'], def: 'Bir bobinin mıknatıslanmasıyla kontakları açıp kapatan elektromekanik anahtar; düşük gerilimle yüksek gerilimi kontrol eder.', lesson: 'l3-anahtar' },
  { id: 'regulator', tr: 'Gerilim regülatörü', en: 'Voltage regulator', alias: ['regülatör'], def: 'Giriş gerilimi ya da yük değişse de çıkışı sabit tutan entegre (ör. 7805 → 5 V).', example: '7805, 9 V’tan 5 V verir; aradaki 4 V ısıya gider.', lesson: 'l4-regulator', see: ['verim', 'dropout'] },
  { id: 'dropout', tr: 'Düşüm (dropout) gerilimi', en: 'Dropout voltage', alias: ['dropout'], def: 'Regülatörün çalışması için girişin çıkıştan en az ne kadar yüksek olması gerektiği (7805’te ≈2 V).', lesson: 'l4-regulator' },
  { id: 'opamp', tr: 'İşlemsel yükselteç (op-amp)', en: 'Operational amplifier', alias: ['op-amp', 'opamp', 'işlemsel yükselteç'], def: 'İki girişinin farkını çok büyük kazançla yükselten entegre. Geri beslemeyle yükselteç, geri beslemesiz karşılaştırıcı olur.', formula: 'Evirmeyen: A = 1 + Rf / Rg', lesson: 'l4-opamp', see: ['karsilastirici', 'geri-besleme'] },
  { id: 'karsilastirici', tr: 'Karşılaştırıcı', en: 'Comparator', alias: ['karşılaştırıcı'], def: 'İki gerilimi karşılaştırıp büyük olana göre çıkışı YÜKSEK ya da DÜŞÜK yapan devre.', lesson: 'l4-opamp' },
  { id: 'geri-besleme', tr: 'Geri besleme', en: 'Feedback', alias: ['geri besleme'], def: 'Çıkışın bir kısmının girişe geri verilmesi. Negatif geri besleme kazancı sabitler, pozitif geri besleme salınım üretir.', lesson: 'l4-opamp' },
  { id: '555', tr: '555 zamanlayıcı', en: '555 timer', alias: ['555'], def: 'Kararsız (sürekli kare dalga) ya da tek kararlı (tek darbe) çalışabilen klasik zamanlayıcı entegre.', formula: 'f = 1,44 / ((R1 + 2·R2) · C)', lesson: 'l4-555', see: ['dolulukorani'] },
  { id: 'trafo', tr: 'Transformatör (trafo)', en: 'Transformer', alias: ['trafo', 'transformatör'], def: 'İki sargı arasında manyetik bağ ile AC gerilimi yükselten ya da düşüren parça.', formula: 'V2 / V1 = N2 / N1', lesson: 'l5-dogrultma' },
  { id: 'dogrultma', tr: 'Doğrultma', en: 'Rectification', alias: ['doğrult'], def: 'AC’yi diyotlarla tek yönlü (darbeli DC) hale getirme. Köprü doğrultucu 4 diyotla iki yarım dalgayı da kullanır.', lesson: 'l5-dogrultma', see: ['dalgalanma'] },
  { id: 'dalgalanma', tr: 'Dalgalanma (ripple)', en: 'Ripple', alias: ['dalgalanma', 'ripple'], def: 'Doğrultulmuş gerilimde kalan AC salınım; büyük filtre kondansatörü dalgalanmayı azaltır.', formula: 'ΔV ≈ I / (f · C)', lesson: 'l5-dogrultma' },
  { id: 'ldr', tr: 'LDR (ışığa bağımlı direnç)', en: 'Photoresistor', alias: ['ldr', 'fotodirenç'], def: 'Işık arttıkça direnci düşen sensör. Karanlıkta MΩ, güneşte ~100 Ω.', lesson: 'l3-sensor' },
  { id: 'termistor', tr: 'Termistör (NTC)', en: 'Thermistor', alias: ['termistör', 'ntc'], def: 'Sıcaklıkla direnci değişen sensör. NTC’de sıcaklık arttıkça direnç düşer.', lesson: 'l3-sensor' },
  { id: 'sensor', tr: 'Sensör (algılayıcı)', en: 'Sensor', alias: ['sensör', 'algılayıcı'], def: 'Fiziksel bir büyüklüğü (ışık, sıcaklık, mesafe…) elektrik sinyaline çeviren eleman.', lesson: 'l3-sensor' },
  { id: 'anahtar', tr: 'Anahtar', en: 'Switch', alias: ['anahtar'], def: 'Devreyi elle açıp kapatan parça. Buton basılıyken, anahtar konumunda kalır.', lesson: 'l3-anahtar' },
  { id: 'sigorta', tr: 'Sigorta', en: 'Fuse', alias: ['sigorta'], def: 'Akım sınırı aşılınca eriyerek devreyi kesen koruma elemanı.', lesson: 'l1-kisadevre' },
  { id: 'lehim', tr: 'Lehim', en: 'Solder', alias: ['lehim', 'lehimle'], def: 'Parça bacağını karttaki bakır pede, kendisinden düşük sıcaklıkta eriyen bir alaşımla (ör. Sn63Pb37, 183 °C) birleştirme işlemi ve bu alaşım.', example: 'Havya 330 °C, lehim teli 0,8 mm.', lesson: 'l13-guvenlik' },
  { id: 'havya', tr: 'Havya', en: 'Soldering iron', alias: ['havya'], def: 'Ucu 300–370 °C’ye ısınan, lehim yapmakta kullanılan el aleti; istasyonlu modellerde sıcaklık ayarlanır.', lesson: 'l13-guvenlik' },
  { id: 'flux', tr: 'Flux (dekapan)', en: 'Flux', alias: ['flux', 'dekapan'], def: 'Isınınca metal yüzeyindeki oksidi çözen ve lehimin akmasını sağlayan reçine; lehim telinin içinde de bulunur.', lesson: 'l13-guvenlik' },
  { id: 'soguk-eklem', tr: 'Soğuk eklem', en: 'Cold joint', alias: ['soğuk eklem', 'soğuk lehim'], def: 'Ped ya da bacak yeterince ısınmadan yapılan, lehimin yüzeyi ıslatmadığı mat ve topak eklem; elektriksel bağlantı yoktur.', lesson: 'l13-hatalar' },
  { id: 'lehim-kopru', tr: 'Lehim köprüsü', en: 'Solder bridge', alias: ['köprü', 'lehim köprüsü'], def: 'Fazla lehimin komşu iki pedi birleştirmesi; istenmeyen kısa devredir. Fitil ile temizlenir.', lesson: 'l13-hatalar' },
  { id: 'islatma', tr: 'Islatma', en: 'Wetting', alias: ['ıslatma', 'ıslat'], def: 'Erimiş lehimin metal yüzeye yayılıp yapışması. İyi eklem ancak ped ve bacak erime sıcaklığını geçince oluşur.', lesson: 'l13-eklem' },
  { id: 'lehim-pompasi', tr: 'Lehim pompası', en: 'Desoldering pump', alias: ['pompa'], def: 'Eriyik lehimi yaylı vakumla çeken sökme aleti.', lesson: 'l13-sokme' },
  { id: 'fitil', tr: 'Lehim fitili', en: 'Desoldering wick', alias: ['fitil', 'lehim emici'], def: 'Isıtılınca eriyik lehimi kılcallıkla emen ince bakır örgü; köprü temizlemede kullanılır.', lesson: 'l13-sokme' },
  { id: 'pertinaks', tr: 'Pertinaks (delikli kart)', en: 'Perfboard', alias: ['pertinaks', 'delikli pertinaks'], def: 'Her deliğinde ayrı bakır ped bulunan, kalıcı prototipler için lehimlenen delikli kart.', lesson: 'l13-eklem' },
  { id: 'stripboard', tr: 'Şeritli pertinaks', en: 'Stripboard', alias: ['şeritli pertinaks', 'stripboard'], def: 'Satırları bakır şeritlerle bağlı delikli kart; gereken yerde şerit kesilir.', lesson: 'l13-hatalar' },
  { id: 'ped', tr: 'Ped', en: 'Pad', alias: ['ped'], def: 'Kartta parça bacağının lehimlendiği bakır halka ya da yüzey.', lesson: 'l13-eklem' },
  { id: 'breadboard', tr: 'Breadboard', en: 'Breadboard', alias: ['breadboard'], def: 'Lehim yapmadan parça takılan delikli deney tahtası. Ortadaki 5’li dikey sıralar ve kenardaki güç rayları kendi içinde bağlıdır.', lesson: 'l3-breadboard' },
  { id: 'entegre', tr: 'Entegre devre (IC)', en: 'Integrated circuit', alias: ['entegre'], def: 'Çok sayıda transistör ve parçanın tek bir yonga üzerinde bulunduğu devre. Pin 1 çentiğin solundadır.', lesson: 'l4-555' },

  // --------------------------------------------------------------- ölçüm
  { id: 'multimetre', tr: 'Multimetre', en: 'Multimeter', alias: ['multimetre'], def: 'Gerilim, akım, direnç ve süreklilik ölçen cihaz.', lesson: 'l1-multimetre', see: ['voltmetre', 'ampermetre'] },
  { id: 'voltmetre', tr: 'Voltmetre', en: 'Voltmeter', alias: ['voltmetre'], def: 'Gerilim ölçer; ölçülen parçaya paralel bağlanır, iç direnci çok yüksektir.', lesson: 'l1-multimetre' },
  { id: 'ampermetre', tr: 'Ampermetre', en: 'Ammeter', alias: ['ampermetre'], def: 'Akım ölçer; devreye seri bağlanır, iç direnci çok düşüktür. Paralel bağlanırsa kısa devre olur!', lesson: 'l1-multimetre' },
  { id: 'osiloskop', tr: 'Osiloskop', en: 'Oscilloscope', alias: ['osiloskop'], def: 'Gerilimin zamanla değişimini grafik olarak gösteren ölçü aleti.', lesson: 'l5-osiloskop' },
  { id: 'sureklilik', tr: 'Süreklilik testi', en: 'Continuity test', alias: ['süreklilik'], def: 'İki nokta arasında bağlantı olup olmadığını bip sesiyle gösteren multimetre modu.', lesson: 'l1-multimetre' },

  // --------------------------------------------------------------- dijital ve mikrodenetleyici
  { id: 'dijital', tr: 'Dijital sinyal', en: 'Digital signal', alias: ['dijital'], def: 'Yalnızca iki seviyesi olan sinyal: 0 (LOW) ve 1 (HIGH).', lesson: 'l6-kapilar', see: ['analog'] },
  { id: 'analog', tr: 'Analog sinyal', en: 'Analog signal', alias: ['analog'], def: 'Sürekli, herhangi bir değeri alabilen sinyal (ör. potansiyometre gerilimi).', lesson: 'l6-adc' },
  { id: 'mantik-kapisi', tr: 'Mantık kapısı', en: 'Logic gate', alias: ['mantık kapı', 'kapı'], def: 'Dijital girişlerden mantık işlemi (AND, OR, NOT, NAND, XOR) yapan devre.', lesson: 'l6-kapilar', see: ['dogruluk-tablosu'] },
  { id: 'dogruluk-tablosu', tr: 'Doğruluk tablosu', en: 'Truth table', alias: ['doğruluk tablo'], def: 'Bir mantık devresinin tüm giriş kombinasyonları için çıkışlarını gösteren tablo.', lesson: 'l6-kapilar' },
  { id: 'flipflop', tr: 'Flip-flop', en: 'Flip-flop', alias: ['flip-flop', 'flipflop'], def: 'Bir biti hatırlayan dijital devre; saat kenarında girişi örnekler. Sayıcı ve kaydedicilerin temeli.', lesson: 'l6-flipflop' },
  { id: 'sayici', tr: 'Sayıcı', en: 'Counter', alias: ['sayıcı'], def: 'Gelen darbeleri sayan dijital devre (ör. CD4017 onluk sayıcı).', lesson: 'l6-sayici' },
  { id: 'pull-up', tr: 'Yukarı / aşağı çekme direnci', en: 'Pull-up / pull-down resistor', alias: ['pull-up', 'pull-down', 'çekme direnc'], def: 'Boşta kalan bir dijital girişi kesin bir seviyede (HIGH ya da LOW) tutan direnç.', lesson: 'l6-buton' },
  { id: 'yuzen', tr: 'Yüzen (boşta) giriş', en: 'Floating input', alias: ['boşta', 'yüzen'], def: 'Hiçbir şeye bağlı olmayan giriş; gürültüyle rastgele 0/1 okur. Çekme direnciyle önlenir.', lesson: 'l6-buton' },
  { id: 'mikrodenetleyici', tr: 'Mikrodenetleyici', en: 'Microcontroller', alias: ['mikrodenetleyici'], def: 'İşlemci, bellek ve giriş/çıkış birimlerini tek yongada toplayan, programlanabilir küçük bilgisayar (Arduino’daki ATmega328P).', lesson: 'l6-blink' },
  { id: 'gpio', tr: 'GPIO pini', en: 'GPIO pin', alias: ['gpio'], def: 'Program ile giriş ya da çıkış yapılabilen genel amaçlı pin.', lesson: 'l6-blink' },
  { id: 'pwm', tr: 'PWM (darbe genişlik modülasyonu)', en: 'Pulse-width modulation', alias: ['pwm'], def: 'Bir pini hızla açıp kapatarak ortalama gücü ayarlama yöntemi. LED parlaklığı ve motor hızı için kullanılır.', formula: 'V_ort = doluluk × V', lesson: 'l6-pwm', see: ['dolulukorani'] },
  { id: 'dolulukorani', tr: 'Doluluk oranı', en: 'Duty cycle', alias: ['doluluk'], def: 'Bir periyotta sinyalin YÜKSEK kaldığı sürenin yüzdesi.', formula: 'D = t_yüksek / T', example: 'analogWrite(9, 64) → %25.', lesson: 'l6-pwm' },
  { id: 'adc', tr: 'ADC (analog-dijital çevirici)', en: 'Analog-to-digital converter', alias: ['adc', 'analog-dijital'], def: 'Analog gerilimi sayıya çeviren birim. Uno’da 10 bit: 0–5 V → 0–1023.', formula: 'değer = V / V_ref × (2ⁿ − 1)', lesson: 'l6-adc' },
  { id: 'cozunurluk', tr: 'Çözünürlük', en: 'Resolution', alias: ['çözünürlük'], def: 'Bir ADC’nin ayırt edebildiği en küçük değişim; 10 bit 5 V’ta ≈4,9 mV.', lesson: 'l6-adc' },
  { id: 'seri-haberlesme', tr: 'Seri haberleşme (UART)', en: 'Serial communication', alias: ['seri port', 'uart', 'seri haberleşme'], def: 'Verinin tek hat üzerinden bit bit gönderilmesi. Arduino’da Serial.print ile bilgisayara yazılır.', lesson: 'l6-seri', see: ['baud'] },
  { id: 'baud', tr: 'Baud hızı', en: 'Baud rate', alias: ['baud'], def: 'Seri haberleşmede saniyede gönderilen bit sayısı; iki taraf aynı hızda olmalı (ör. 9600).', lesson: 'l6-seri' },
  { id: 'kesme', tr: 'Kesme (interrupt)', en: 'Interrupt', alias: ['kesme', 'interrupt'], def: 'Bir olay (pin değişimi, zamanlayıcı) olunca ana programı durdurup özel bir fonksiyonu (ISR) hemen çalıştırma mekanizması.', lesson: 'l6-kesme' },
  { id: 'i2c', tr: 'I²C', en: 'I2C bus', alias: ['i2c'], def: 'İki hatlı (SDA, SCL) adresli haberleşme yolu; LCD, OLED, sensörler kullanır. Uno’da A4/A5.', lesson: 'l6-sensor' },
  { id: 'debounce', tr: 'Sıçrama giderme (debounce)', en: 'Debounce', alias: ['debounce', 'sıçrama'], def: 'Mekanik butonun basılırken birkaç ms boyunca açılıp kapanmasını (sıçrama) yazılım ya da RC ile süzme.', lesson: 'l6-buton' },
  { id: 'degisken', tr: 'Değişken', en: 'Variable', alias: ['değişken'], def: 'Programda bir değeri tutan, adı ve türü olan bellek alanı (ör. int sayac = 0;).', lesson: 'l7-degisken' },
  { id: 'fonksiyon', tr: 'Fonksiyon', en: 'Function', alias: ['fonksiyon'], def: 'Bir işi yapan, adıyla çağrılabilen kod bloğu; parametre alıp değer döndürebilir.', lesson: 'l7-fonksiyon' },
  { id: 'dongu', tr: 'Döngü', en: 'Loop', alias: ['döngü'], def: 'Bir kod bloğunu tekrar tekrar çalıştıran yapı (for, while). Arduino’da loop() sonsuza dek tekrarlanır.', lesson: 'l7-dongu' },
  { id: 'dizi', tr: 'Dizi', en: 'Array', alias: ['dizi'], def: 'Aynı türden birden çok değeri sırayla tutan yapı; elemanlara indeksle (0’dan başlayarak) erişilir.', lesson: 'l7-dizi' },
  { id: 'durum-makinesi', tr: 'Durum makinesi', en: 'State machine', alias: ['durum makine'], def: 'Programın belirli durumlar (ör. KIRMIZI, YEŞİL) arasında kurallara göre geçiş yaptığı tasarım.', lesson: 'l7-durum' },
  { id: 'millis', tr: 'millis() ile zamanlama', en: 'millis() timing', alias: ['millis'], def: 'delay() ile beklemek yerine geçen süreyi ölçerek birden çok işi aynı anda yürütme yöntemi.', lesson: 'l7-millis' },

  // --------------------------------------------------------------- üniversite (seviye 14–19)
  { id: 'dugum-gerilimi', tr: 'Düğüm gerilimleri yöntemi', en: 'Nodal analysis', alias: ['düğüm gerilimleri'], def: 'Bir referans (toprak) seçilip her düğüm için Kirchhoff akım yasası yazılır; bilinmeyenler düğüm gerilimleridir. Simülatörlerin (SPICE, MNA) kullandığı yöntemdir.', formula: 'Σ (V_k − V_j) / R = I_kaynak', lesson: 'l14-dugum', see: ['kirchhoff-akim', 'dugum'] },
  { id: 'superpozisyon', tr: 'Süperpozisyon', en: 'Superposition', alias: ['süperpozisyon'], def: 'Doğrusal bir devrede her kaynağın etkisi ayrı ayrı (diğerleri sıfırlanarak) bulunup toplanabilir. Gerilim kaynağı kısa devre, akım kaynağı açık devre yapılarak sıfırlanır.', lesson: 'l14-superpozisyon' },
  { id: 'thevenin', tr: 'Thevenin eşdeğeri', en: 'Thevenin equivalent', alias: ['thevenin', 'norton'], def: 'İki uçtan bakılan her doğrusal devre, bir gerilim kaynağı V_th ile seri bir R_th’ye indirgenebilir. Norton eşdeğeri: I_N = V_th / R_th akım kaynağı ve paralel R_th.', formula: 'V_th = V_açık,  R_th = V_açık / I_kısa', example: 'Maksimum güç aktarımı R_yük = R_th iken olur.', lesson: 'l14-thevenin', see: ['maks-guc'] },
  { id: 'maks-guc', tr: 'Maksimum güç aktarımı', en: 'Maximum power transfer', alias: ['maksimum güç'], def: 'Yüke aktarılan güç, yük direnci kaynağın iç (Thevenin) direncine eşitken en büyüktür; bu noktada verim %50’dir.', formula: 'P_maks = V_th² / (4·R_th)', lesson: 'l14-maxguc', see: ['thevenin'] },
  { id: 'sonum-orani', tr: 'Sönüm oranı', en: 'Damping ratio', alias: ['sönüm oranı', 'sönüm'], def: 'İkinci derece sistemin salınım eğilimini gösteren boyutsuz sayı ζ. ζ < 1 az sönümlü (salınımlı), ζ = 1 kritik, ζ > 1 aşırı sönümlü.', formula: 'Seri RLC: ζ = (R/2)·√(C/L)', lesson: 'l15-sonum', see: ['q-faktoru'] },
  { id: 'laplace', tr: 'Laplace dönüşümü', en: 'Laplace transform', alias: ['laplace'], def: 'Diferansiyel denklemleri s-domeninde cebirsel denklemlere çeviren dönüşüm. Empedanslar: R, sL, 1/(sC).', formula: 'Son değer: f(∞) = lim s→0 s·F(s)', lesson: 'l15-laplace' },
  { id: 'fazor', tr: 'Fazör', en: 'Phasor', alias: ['fazör'], def: 'Sabit frekanslı sinüsoidal büyüklüğün genlik ve fazını taşıyan karmaşık sayı. AC devreler fazörlerle Ohm yasası gibi çözülür.', formula: 'v(t) = V_m cos(ωt + φ)  ↔  V = V_m∠φ', lesson: 'l16-fazor', see: ['empedans'] },
  { id: 'q-faktoru', tr: 'Kalite faktörü (Q)', en: 'Quality factor', alias: ['kalite faktörü', 'q faktörü'], def: 'Rezonans devresinin seçiciliği: rezonans frekansının bant genişliğine oranı. Seri RLC’de rezonansta V_C = Q·V.', formula: 'Q = ω₀L / R = 1 / (2ζ),  BW = f₀ / Q', lesson: 'l16-rezonans', see: ['sonum-orani'] },
  { id: 'guc-faktoru', tr: 'Güç faktörü', en: 'Power factor', alias: ['güç faktörü'], def: 'Aktif gücün görünür güce oranı; sinüsoidal durumda gerilim ile akım arasındaki faz açısının kosinüsü. Düşük güç faktörü aynı iş için daha büyük akım demektir.', formula: 'PF = P / S = cos φ', example: 'Endüktif yüke paralel kondansatör PF’yi 1’e yaklaştırır.', lesson: 'l16-pf' },
  { id: 'kucuk-sinyal', tr: 'Küçük sinyal modeli', en: 'Small-signal model', alias: ['küçük sinyal'], def: 'Doğrusal olmayan bir elemanın (diyot, transistör) çalışma noktası etrafında doğrusallaştırılmış eşdeğeri. Kazanç hesapları bu modelle yapılır.', formula: 'BJT: r_e = V_T / I_E ≈ 26 mV / I_E', lesson: 'l17-ce', see: ['gm'] },
  { id: 'gm', tr: 'Geçiş iletkenliği (g_m)', en: 'Transconductance', alias: ['geçiş iletkenliği'], def: 'Çıkış akımındaki küçük değişimin giriş gerilimindeki değişime oranı. Ortak kaynak/emetör kazancı ≈ −g_m·R_D.', formula: 'BJT: g_m = I_C / V_T,  MOSFET: g_m = 2·I_D / (V_GS − V_th)', lesson: 'l17-mosfet', see: ['kucuk-sinyal'] },
  { id: 'karnaugh', tr: 'Karnaugh haritası', en: 'Karnaugh map', alias: ['karnaugh'], def: 'Boole fonksiyonlarını sadeleştirmek için Gray kodu sıralı tablo; komşu 1’ler 2’nin kuvveti boyutunda gruplanarak değişkenler elenir.', lesson: 'l19-karnaugh', see: ['dogruluk-tablosu'] },
  { id: 'buck', tr: 'Buck / boost dönüştürücü', en: 'Buck / boost converter', alias: ['buck', 'boost'], def: 'Anahtar, bobin, diyot ve kondansatörle DC gerilimi yüksek verimle düşüren (buck) ya da yükselten (boost) anahtarlamalı güç devreleri.', formula: 'Buck: V_ç = D·V_g    Boost: V_ç = V_g / (1 − D)', lesson: 'l19-buck', see: ['dolulukorani', 'verim'] },
  { id: 'pid', tr: 'PID kontrol', en: 'PID control', alias: ['pid'], def: 'Hatanın kendisi (P), integrali (I) ve türevi (D) ile kontrol sinyali üreten geri beslemeli kontrolcü. I terimi kalıcı hatayı sıfırlar.', formula: 'u = Kp·e + Ki·∫e dt + Kd·de/dt', lesson: 'l19-pid', see: ['geri-besleme'] },
  // ---- Robotik ve drone (v1.20)
  { id: 'tork', tr: 'Tork (döndürme momenti)', en: 'Torque', unit: 'N·m', alias: ['tork'], def: 'Bir kuvvetin döndürme etkisi: kuvvet × kol uzunluğu. DC motorda tork akımla orantılıdır; tekerlekte yere uygulanan kuvvet F = τ / r’dir.', formula: 'τ = F · r = Kt · I', example: '0,1 N·m tork 3,3 cm yarıçaplı tekerlekte ~3 N itiş verir.', lesson: 'l20-motor', see: ['geri-emf', 'disli-orani'] },
  { id: 'geri-emf', tr: 'Geri EMF', en: 'Back EMF', alias: ['geri emf'], def: 'Dönen motorun sargılarında oluşan, besleme gerilimine karşı koyan gerilim. Devir arttıkça büyür, bu yüzden boşta dönen motor az akım çeker.', formula: 'E = Ke · ω,  I = (V − Ke·ω) / R', lesson: 'l20-motor', see: ['tork'] },
  { id: 'disli-orani', tr: 'Dişli oranı', en: 'Gear ratio', alias: ['dişli oranı', 'redüktör'], def: 'Giriş ve çıkış devirlerinin oranı. 1:48 dişli devri 48’e böler, torku (kayıplar hariç) 48 ile çarpar.', formula: 'n_çıkış = n_giriş / oran', example: 'TT motor: 9600 → 200 dev/dk.', lesson: 'l20-motor', see: ['tork'] },
  { id: 'tekerlek-enkoderi', tr: 'Tekerlek enkoderi', en: 'Wheel encoder', alias: ['tekerlek enkoderi'], def: 'Tekerlek dönüşünü darbe olarak sayan sensör (delikli disk + optik çatal ya da manyetik). Darbe sayısından yol ve dönüş açısı (odometri) hesaplanır.', formula: 'yol = darbe × π·d / delik', example: '20 delik, Ø6,6 cm → darbe başına 1,04 cm.', lesson: 'l20-enkoder', see: ['kesme', 'odometri'] },
  { id: 'kinematik', tr: 'Kinematik (ileri / ters)', en: 'Forward / inverse kinematics', alias: ['kinematik', 'ters kinematik', 'ileri kinematik'], def: 'Robot kolunda eklem açılarından uç konumunu bulmak (ileri) ya da istenen uç konumu için açıları bulmak (ters). Ters kinematikte birden çok ya da hiç çözüm olmayabilir.', formula: 'cos θ₂ = (d² − L₁² − L₂²) / (2·L₁·L₂)', lesson: 'l20-kol' },
  { id: 'ters-sarkac', tr: 'Ters sarkaç', en: 'Inverted pendulum', alias: ['ters sarkaç'], def: 'Ağırlık merkezi dönme ekseninin üstünde olan, kendi başına kararsız sistem. Denge robotu ve roketler örnektir; sürekli geri besleme ister.', lesson: 'l20-denge', see: ['tamamlayici-filtre', 'pid'] },
  { id: 'tamamlayici-filtre', tr: 'Tamamlayıcı filtre', en: 'Complementary filter', alias: ['tamamlayıcı filtre'], def: 'Jiroskobun kısa vadede doğru ama kayan açısını, ivmeölçerin uzun vadede doğru ama gürültülü açısıyla birleştiren basit füzyon filtresi.', formula: 'açı = 0,98·(açı + ω·dt) + 0,02·açı_ivme', lesson: 'l20-denge', see: ['ters-sarkac'] },
  { id: 'itki', tr: 'İtki', en: 'Thrust', unit: 'N (ya da g)', alias: ['itki'], def: 'Pervanenin havayı hızlandırarak ürettiği tepki kuvveti. Statik itki devrin karesiyle, çapın dördüncü kuvvetiyle artar.', formula: 'T = Ct · ρ · n² · D⁴', example: '2207 motor + 5" pervane 4S’de ~1,8 kg.', lesson: 'l21-itki', see: ['itki-agirlik'] },
  { id: 'itki-agirlik', tr: 'İtki/ağırlık oranı (T/W)', en: 'Thrust-to-weight ratio', alias: ['itki/ağırlık', 'itki-ağırlık'], def: 'Tüm motorların tam gaz itkisinin kalkış ağırlığına oranı. 2 sakin uçuş, 4–6 kamera/uzun menzil, 8–12 freestyle/yarış.', formula: 'T/W = ΣT_max / m', lesson: 'l21-tasarim', see: ['itki', 'aski-gazi'] },
  { id: 'aski-gazi', tr: 'Askı gazı', en: 'Hover throttle', alias: ['askı gazı'], def: 'Drone’un havada asılı kalması için gereken gaz yüzdesi. %50’nin altında olmalı ki manevra ve rüzgâr payı kalsın.', lesson: 'l21-tasarim', see: ['itki-agirlik'] },
  { id: 'kv', tr: 'KV (motor sabiti)', en: 'KV rating', unit: 'dev/dk/V', alias: ['KV değeri'], def: 'Fırçasız motorun volt başına yüksüz devri. Düşük KV büyük pervane/yüksek gerilim, yüksek KV küçük pervane içindir. Tork sabiti Kt = 9,55/KV.', formula: 'n₀ = KV · V', example: '1750KV × 16,8 V = 29 400 dev/dk.', lesson: 'l21-kv', see: ['esc', 'c-degeri'] },
  { id: 'esc', tr: 'ESC (elektronik hız kontrolcüsü)', en: 'Electronic speed controller', alias: ['ESC'], def: 'Fırçasız motorun üç fazını MOSFET köprüsüyle sırayla anahtarlayan sürücü. Girişi 1000–2000 µs servo darbesi (ya da DShot). Açılışta düşük gazla silahlanır.', lesson: 'l21-kv', see: ['kv'] },
  { id: 'c-degeri', tr: 'C değeri (pil)', en: 'C rating', alias: ['C değeri'], def: 'Pilin kapasitesine göre verebileceği sürekli akım katsayısı. 1300 mAh 100C → 130 A.', formula: 'I_max = C × kapasite (Ah)', lesson: 'l21-kv', see: ['kv'] },
  { id: 'airmode', tr: 'Airmode', en: 'Airmode', alias: ['airmode'], def: 'Gaz sıfırken bile PID düzeltmesinin motorlara uygulanmasını sağlayan mikser kipi; motorlar doyduğunda dönüş eksenleri önceliklidir. Akrobasi ve ters uçuşta kontrolü korur.', lesson: 'l21-pid', see: ['pid'] },
  { id: 'ileri-besleme', tr: 'İleri besleme (FF)', en: 'Feedforward', alias: ['ileri besleme'], def: 'Hatanın oluşmasını beklemeden, hedefin değişimine doğrudan tepki veren kontrol terimi. Drone’da çubuk hareketini P’ye yük bindirmeden hızla iletir.', lesson: 'l21-pid', see: ['pid'] },
  { id: 'asim', tr: 'Aşım ve oturma süresi', en: 'Overshoot / settling time', alias: ['aşım', 'oturma süresi'], def: 'Adım cevabında çıkışın hedefi yüzde kaç geçtiği (aşım) ve ±%5 bandına girip kaldığı an (oturma süresi). Az sönüm → büyük aşım ve salınım.', lesson: 'l21-pid', see: ['pid'] },
  { id: 'yer-etkisi', tr: 'Yer etkisi', en: 'Ground effect', alias: ['yer etkisi'], def: 'Pervane yere yakınken (yaklaşık bir çap mesafesinde) aşağı itilen hava yerden geri döner ve itki artar. Drone yere yaklaşınca “yastık” üzerinde yüzer gibi davranır.', lesson: 'l21-mod', see: ['itki'] },
  { id: 'odometri', tr: 'Odometri (ölü hesap)', en: 'Odometry (dead reckoning)', alias: ['odometri', 'ölü hesap'], def: 'Tekerleklerin aldığı yoldan robotun konumunu (x, y) ve yönünü (θ) küçük adımlarla toplayarak bulmak. Dış referans olmadığından küçük hatalar (özellikle yön hatası) zamanla birikir.', formula: 'd = (dL + dR)/2,  Δθ = (dL − dR)/B,  x += d·cos θ,  y += d·sin θ', example: '3° yön hatası 1 m’de ~5 cm yana kayma yapar.', lesson: 'l20-odometri', see: ['tekerlek-enkoderi'] },
  { id: 'acc', tr: 'Adaptif hız sabitleyici (ACC)', en: 'Adaptive cruise control', alias: ['adaptif hız sabitleyici', 'ACC'], def: 'Öndeki aracı mesafe sensörüyle izleyip aralığı korumak için hızı ayarlayan denetim. Hata = ölçülen aralık − hedef aralık; I terimi sabit hızda gereken gazı, D terimi yaklaşma hızını yakalar.', formula: 'hız = Kp·e + Ki·∫e dt + Kd·de/dt,  e = aralık − hedef', lesson: 'l20-konvoy', see: ['pid'] },
  { id: 'bfs', tr: 'Genişlik öncelikli arama (BFS)', en: 'Breadth-first search', alias: ['genişlik öncelikli arama', 'BFS'], def: 'Başlangıçtan komşu komşu yayılan, düğümleri uzaklık sırasıyla bir kuyrukla ziyaret eden arama. Eşit adımlı ızgarada hedefe ilk varış en kısa yoldur; her düğümün nereden gelindiği saklanıp yol geri izlenir.', example: '23 × 23 hücrelik ızgarada 529 düğüm.', lesson: 'l21-yasak', see: ['yasak-bolge'] },
  { id: 'yasak-bolge', tr: 'Uçuşa yasak bölge (geofence)', en: 'No-fly zone (geofence)', alias: ['uçuşa yasak bölge', 'yasak bölge', 'geofence'], def: 'Drone’un girmemesi gereken (havaalanı çevresi, hastane, kalabalık) sanal sınırlı alan. Yol planlamada bu alanlar GPS hatası kadar güvenlik payıyla genişletilip kapalı sayılır.', lesson: 'l21-yasak', see: ['bfs'] },
  { id: 'saf-takip', tr: 'Saf takip (pure pursuit)', en: 'Pure pursuit', alias: ['saf takip', 'ileri bakış', 'pure pursuit'], def: 'Yol izlemede hedefi, yolun üstünde birkaç metre (ileri bakış mesafesi) öndeki bir nokta olarak seçme yöntemi. Büyük ileri bakış yumuşak ama virajı keser; küçük ileri bakış hatta yakın ama titrek izler.', lesson: 'l21-hat', see: ['pid'] },
  { id: 'acik-kapali-cevrim', tr: 'Açık / kapalı çevrim denetim', en: 'Open / closed-loop control', alias: ['açık çevrim', 'kapalı çevrim', 'geri besleme', 'feedback'], def: 'Açık çevrimde çıkış (ör. PWM) ölçüm yapılmadan sabit verilir; yük, eğim ya da pil değişince sonuç kayar. Kapalı çevrimde çıkış ölçülür (enkoder, sensör) ve hedefle farkı denetleyiciye (P, PI, PID) geri beslenir.', formula: 'PWM = taban + KP·e + KI·∫e dt,  e = hedef − ölçülen', example: 'Sabit PWM 95 ile düzde 24 cm/s giden robot yokuşta durur; enkoderli PI aynı yokuşta ~30 cm/s’te kalır.', lesson: 'l20-hiz', see: ['jiroskop'] },
  { id: 'kapsama', tr: 'Alan kapsama (coverage)', en: 'Coverage', alias: ['kapsama', 'coverage', 'robot süpürge'], def: 'Bir robotun (süpürge, çim biçme, tarım) belli sürede üzerinden geçtiği alanın, geçilebilecek toplam alana oranı. Harita kullanmayan robotlar çarp-dön, rastgele açı ve spiral gibi kurallarla kapsamayı artırır; haritalı robotlar şerit şerit gider.', formula: 'kapsama = süpürülen / süpürülebilir alan;  rastgele: ≈ 1 − e^(−iz/alan)', example: '6 m² odada 6 m² iz bırakan rastgele robot ≈ %63 kapsar.', lesson: 'l20-supurge', see: ['braitenberg'] },
  { id: 'braitenberg', tr: 'Braitenberg aracı', en: 'Braitenberg vehicle', alias: ['braitenberg', 'ışık izleyen', 'ışığa giden'], def: 'İki ışık sensörünün doğrudan iki tekere bağlandığı basit robot. Düz bağlantıda parlak taraftaki teker hızlanır ve araç ışıktan kaçar; çapraz bağlantıda karşı teker hızlanır ve araç ışığa yönelir. Karar kodu olmadan canlı gibi davranış çıkar.', formula: 'sol = BAZ + K·(sağ − sol göz),  sağ = BAZ − K·(sağ − sol göz)', example: 'Sağ göz 800, sol 600 → d = 0,6·200 = 120: sol teker 250, sağ 10 → robot sağa, ışığa döner.', lesson: 'l20-isik', see: ['ldr'] },
  { id: 'jiroskop', tr: 'Jiroskop (açısal hız sensörü)', en: 'Gyroscope', alias: ['jiroskop', 'gyro', 'açısal hız'], def: 'Gövdenin bir eksen çevresindeki dönüş hızını (°/s) ölçen sensör (MPU6050 içinde 3 eksen). Açı, hızın zamanla integraliyle bulunur; tekerlek kaymasından etkilenmez ama küçük sıfır hataları zamanla birikir (drift).', formula: 'θ = θ₀ + Σ ω·Δt', example: '0,5 s boyunca 180 °/s → 90° dönüş; 0,5 °/s ofset 1 dakikada 30° kayma yapar.', lesson: 'l20-jiro', see: ['odometri', 'yaw'] },
  { id: 'agl', tr: 'Yerden yükseklik (AGL)', en: 'Height above ground level (AGL)', alias: ['agl', 'yerden yükseklik'], def: 'Drone’un hemen altındaki yüzeye (zemin, çatı, araç) uzaklığı. Barometrik irtifa kalkış noktasına göredir ve bina üstünde değişmez; AGL ise aşağı bakan lidar ya da sonarla ölçülür.', formula: 'AGL = irtifa − yüzey yüksekliği', example: 'İrtifa 10 m, altında 7 m’lik çatı → AGL 3 m.', lesson: 'l21-cati', see: ['yer-etkisi'] },
  { id: 'kutupsal', tr: 'Kutupsal koordinat', en: 'Polar coordinates', alias: ['kutupsal koordinat', 'kutupsal', 'polar'], def: 'Bir noktayı bir merkeze uzaklığı (R) ve açısıyla (a) belirtme biçimi. Bir yapının çevresinde eşit aralıklı noktalar (yörünge, denetim turu) üretmek için kullanılır.', formula: 'x = x₀ + R·cos a,  y = y₀ + R·sin a,  a = atan2(y − y₀, x − x₀)', example: 'Kule (10, 15), R = 7 m, a = 90° → (10, 22).', lesson: 'l21-kule', see: ['saf-takip'] },
  { id: 'yaw', tr: 'Yaw (sapma ekseni)', en: 'Yaw', alias: ['yaw', 'burun yönü', 'yönelim'], def: 'Drone’un düşey eksen çevresindeki dönüşü, yani burnunun baktığı yön. Çok rotorlularda konumdan bağımsız denetlenir: drone bir yöne giderken başka yöne bakabilir. Pervanelerin tork farkıyla döndürülür.', example: 'Kuleyi fotoğraflarken burun kuleye (atan2 ile bulunan açıya) çevrilir.', lesson: 'l21-kule', see: ['kutupsal'] },
  { id: 'failsafe', tr: 'Failsafe', en: 'Failsafe', alias: ['failsafe'], def: 'Kumanda sinyali kesilince ya da pil kritik düşünce uçuş kartının devreye aldığı güvenli davranış: otomatik iniş ya da eve dönüş (RTH).', lesson: 'l21-mod' },
];

// --------------------------------------------------------------- formül kartları

export const FORMULAS = [
  { group: 'Temel', title: 'Ohm yasası', f: 'V = I · R', vars: 'V gerilim (V), I akım (A), R direnç (Ω)', ex: '9 V, 330 Ω → I = 27 mA', lesson: 'l2-ohm' },
  { group: 'Temel', title: 'Elektriksel güç', f: 'P = V · I = I²·R = V²/R', vars: 'P güç (W)', ex: '5 V, 20 mA → 0,1 W', lesson: 'l2-guc' },
  { group: 'Temel', title: 'Enerji', f: 'E = P · t', vars: 'E (J ya da Wh), t süre', ex: '10 W × 3 h = 30 Wh', lesson: 'l2-guc' },
  { group: 'Temel', title: 'Yük', f: 'Q = I · t', vars: 'Q yük (C)', ex: '2 A × 5 s = 10 C', lesson: 'l1-elektrik' },
  { group: 'Devre yasaları', title: 'Seri direnç', f: 'R = R1 + R2 + …', vars: 'Akım aynı, gerilim paylaşılır', ex: '220 + 330 = 550 Ω', lesson: 'l2-seri' },
  { group: 'Devre yasaları', title: 'Paralel direnç', f: '1/R = 1/R1 + 1/R2 + …   (iki direnç: R1·R2/(R1+R2))', vars: 'Gerilim aynı, akım paylaşılır', ex: '100 ∥ 100 = 50 Ω', lesson: 'l2-paralel' },
  { group: 'Devre yasaları', title: 'Gerilim bölücü', f: 'V_çıkış = V_giriş · R2 / (R1 + R2)', vars: 'R2 alt (toprak tarafı) direnç', ex: '9 V, 10k/4k7 → 2,88 V', lesson: 'l2-bolucu' },
  { group: 'Devre yasaları', title: 'Akım bölücü', f: 'I1 = I · R2 / (R1 + R2)', vars: 'İki paralel kol', ex: '30 mA, 100/200 → 20 mA', lesson: 'l2-paralel' },
  { group: 'Devre yasaları', title: 'Kirchhoff', f: 'Σ I_düğüm = 0     Σ V_çevre = 0', vars: 'KAY ve KGY', ex: 'Giren 30 mA = çıkan 10 + 20 mA', lesson: 'l2-kirchhoff' },
  { group: 'Bileşenler', title: 'LED seri direnci', f: 'R = (V_kaynak − V_f) / I', vars: 'V_f LED eşiği, I ≈ 10–20 mA', ex: '(5 − 1,9) / 0,015 ≈ 220 Ω', lesson: 'l3-led' },
  { group: 'Bileşenler', title: 'Kondansatör yükü ve enerjisi', f: 'Q = C · V      E = ½ · C · V²', vars: 'C (F)', ex: '100 µF, 9 V → 4 mJ', lesson: 'l3-kondansator' },
  { group: 'Bileşenler', title: 'RC zaman sabiti', f: 'τ = R · C      V(t) = V·(1 − e^(−t/τ))', vars: '5τ’da ≈ tamamen dolu', ex: '10k × 100 µF = 1 s', lesson: 'l3-kondansator' },
  { group: 'Bileşenler', title: 'Seri / paralel kondansatör', f: 'Paralel: C = C1 + C2    Seri: 1/C = 1/C1 + 1/C2', vars: 'Dirençlerin tersi', ex: '10 µF ∥ 10 µF = 20 µF', lesson: 'l3-kondansator' },
  { group: 'Bileşenler', title: 'Pil ömrü', f: 't ≈ kapasite (mAh) / I (mA)', vars: 'Gerçekte ≈ %80’i', ex: '2000 mAh / 50 mA ≈ 40 h', lesson: 'l1-pil' },
  { group: 'Yarı iletkenler', title: 'BJT akım kazancı', f: 'Ic = β · Ib      Ie = Ic + Ib', vars: 'β ≈ 100–300', ex: 'Ib 0,2 mA, β 150 → 30 mA', lesson: 'l4-kazanc' },
  { group: 'Yarı iletkenler', title: 'Transistör baz direnci (anahtar)', f: 'Rb = (V_pin − 0,7) / (Ic / β × 3)', vars: '×3 doyum için güvenlik payı', ex: '5 V, 100 mA, β 100 → ≈1,4 kΩ', lesson: 'l4-transistor-anahtar' },
  { group: 'Yarı iletkenler', title: 'Regülatör kaybı', f: 'P = (V_giriş − V_çıkış) · I', vars: 'Isı olarak harcanır', ex: '(12 − 5) × 0,5 A = 3,5 W', lesson: 'l4-regulator' },
  { group: 'Yarı iletkenler', title: 'Evirmeyen yükselteç', f: 'A = 1 + Rf / Rg', vars: 'Op-amp, negatif geri besleme', ex: 'Rf 10k, Rg 1k → ×11', lesson: 'l4-opamp' },
  { group: 'Yarı iletkenler', title: '555 kararsız', f: 'f = 1,44 / ((R1 + 2·R2)·C)    D = (R1+R2)/(R1+2·R2)', vars: 'R1 VCC–DIS, R2 DIS–THR', ex: '1k, 47k, 10 µF → 1,5 Hz', lesson: 'l4-555' },
  { group: 'AC', title: 'Frekans ve periyot', f: 'f = 1 / T      ω = 2πf', vars: 'f (Hz), T (s)', ex: '50 Hz → 20 ms', lesson: 'l5-ac' },
  { group: 'AC', title: 'RMS', f: 'V_rms = V_tepe / √2 ≈ 0,707 · V_tepe', vars: 'Sinüs için', ex: '325 V tepe → 230 V rms', lesson: 'l5-ac' },
  { group: 'AC', title: 'Trafo', f: 'V2 / V1 = N2 / N1 = I1 / I2', vars: 'N sarım sayısı', ex: '230 V, 20:1 → 11,5 V', lesson: 'l5-dogrultma' },
  { group: 'AC', title: 'Reaktans', f: 'X_C = 1 / (2πfC)      X_L = 2πfL', vars: 'Ω cinsinden', ex: '1 µF, 1 kHz → 159 Ω', lesson: 'l5-filtre' },
  { group: 'AC', title: 'RC filtre kesim frekansı', f: 'f_c = 1 / (2π·R·C)', vars: '−3 dB noktası', ex: '1k, 100 nF → 1,59 kHz', lesson: 'l5-filtre' },
  { group: 'AC', title: 'Dalgalanma', f: 'ΔV ≈ I / (f · C)', vars: 'Köprü doğrultucuda f = 100 Hz', ex: '0,1 A, 1000 µF → 1 V', lesson: 'l5-dogrultma' },
  { group: 'Dijital', title: 'ADC dönüşümü', f: 'değer = V / V_ref × (2ⁿ − 1)', vars: 'n bit (Uno 10)', ex: '2,5 V → 512', lesson: 'l6-adc' },
  { group: 'Dijital', title: 'PWM ortalama gerilim', f: 'V_ort = (değer / 255) × V_cc', vars: 'analogWrite 0–255', ex: '64 → 1,25 V', lesson: 'l6-pwm' },
  { group: 'Dijital', title: 'map()', f: 'y = (x − a1) · (b2 − a2) / (b1 − a1) + a2', vars: 'Aralık dönüştürme', ex: 'map(512, 0, 1023, 0, 255) = 127', lesson: 'l6-adc' },
  { group: 'Dijital', title: 'Seri hız', f: 'karakter/s ≈ baud / 10', vars: 'Her karakter 10 bit', ex: '9600 → 960 karakter/s', lesson: 'l6-seri' },
  { group: 'Robotik', title: 'Motor akımı ve tork', f: 'I = (V − Ke·ω)/R,  τ = Kt·I', vars: 'Ke geri EMF sabiti, Kt tork sabiti', ex: 'Kilitli motor (ω = 0): I = V/R', lesson: 'l20-motor' },
  { group: 'Robotik', title: 'Tekerlek kuvveti ve hız', f: 'F = τ / r,   v = ω · r', vars: 'r tekerlek yarıçapı', ex: '200 dev/dk, Ø6,6 cm → 69 cm/s', lesson: 'l20-motor' },
  { group: 'Robotik', title: 'Enkoder yolu', f: 'yol = darbe · π·d / N', vars: 'N disk delik sayısı', ex: '96,5 darbe ≈ 1 m (Ø6,6, 20 delik)', lesson: 'l20-enkoder' },
  { group: 'Robotik', title: 'Ters kinematik (2 eklem)', f: 'cos θ₂ = (d² − L₁² − L₂²)/(2L₁L₂)', vars: 'd hedef uzaklığı', ex: '|cos θ₂| > 1 → erişilemez', lesson: 'l20-kol' },
  { group: 'Drone', title: 'Statik itki', f: 'T = Ct · ρ · n² · D⁴', vars: 'n dev/s, D çap (m), ρ 1,225 kg/m³', ex: 'n iki katı → T dört katı', lesson: 'l21-itki' },
  { group: 'Drone', title: 'Yüksüz devir', f: 'n₀ = KV · V', vars: 'KV dev/dk/V', ex: '1750 × 16,8 = 29 400 dev/dk', lesson: 'l21-kv' },
  { group: 'Drone', title: 'Uçuş süresi', f: 't ≈ 0,8 · Ah / I_ort · 60', vars: 'dakika', ex: '1,3 Ah, 15 A → 4,2 dk', lesson: 'l21-kv' },
  { group: 'Drone', title: 'İtki/ağırlık', f: 'T/W = ΣT_max / m', vars: 'g / g', ex: '4 × 1850 g / 550 g ≈ 13', lesson: 'l21-tasarim' },
];

const norm = (s) => String(s).toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Türkçe ünsüz yumuşaması: direnç → direnci, renk → rengi, kazanç → kazancı */
const SOFT = { ç: 'c', k: 'ğ', p: 'b', t: 'd' };
function variants(a) {
  const out = [a];
  const last = a.at(-1);
  if (SOFT[last] && a.length >= 4) out.push(a.slice(0, -1) + SOFT[last]);
  if (last === 'k' && a.length >= 4) out.push(`${a.slice(0, -1)}g`); // renk → rengi
  return out;
}

/** id ya da yazılışla terim bul ("Ohm yasası", "direnci", "ohm-yasasi") */
export function findTerm(q) {
  const k = norm(q);
  if (!k) return null;
  const byId = TERMS.find((t) => t.id === q || norm(t.id) === k);
  if (byId) return byId;
  const exact = TERMS.find((t) => norm(t.tr) === k || norm(t.en) === k || (t.alias || []).some((a) => norm(a) === k));
  if (exact) return exact;
  // ekli biçim: "direnci", "akımın"
  let best = null;
  for (const t of TERMS)
    for (const a of t.alias || [])
      for (const v of variants(norm(a))) {
        if (v.length >= 3 && k.startsWith(v) && k.length - v.length <= 5 && (!best || v.length > best.len)) best = { t, len: v.length };
      }
  return best?.t || null;
}

/** Arama (sözlük listesi için) */
export function searchTerms(q) {
  const k = norm(q);
  if (!k) return TERMS.slice().sort((a, b) => a.tr.localeCompare(b.tr, 'tr'));
  return TERMS.filter((t) => [t.tr, t.en, t.def, ...(t.alias || [])].some((x) => norm(x).includes(k))).sort((a, b) => {
    const as = norm(a.tr).startsWith(k) ? 0 : 1;
    const bs = norm(b.tr).startsWith(k) ? 0 : 1;
    return as - bs || a.tr.localeCompare(b.tr, 'tr');
  });
}

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let AUTO_RE = null;
let AUTO_MAP = null;
function autoRe() {
  if (AUTO_RE) return AUTO_RE;
  AUTO_MAP = new Map();
  const alts = [];
  for (const t of TERMS) {
    if (t.auto === false) continue;
    for (const a of t.alias || []) {
      if (a.length < 3) continue;
      for (const v of variants(a.toLocaleLowerCase('tr'))) {
        if (!AUTO_MAP.has(v)) AUTO_MAP.set(v, t);
        alts.push(v);
      }
    }
  }
  alts.sort((x, y) => y.length - x.length);
  AUTO_RE = new RegExp(`(^|[^\\p{L}\\p{N}])(${alts.map(escRe).join('|')})(\\p{L}{0,6})`, 'giu');
  return AUTO_RE;
}

/**
 * HTML metninde (etiketlerin ve <code>’un dışında) bilinen terimlerin ilk geçişini sözlük bağlantısı yapar.
 * seen: aynı terimi bir derste bir kez bağlamak için paylaşılan küme.
 */
export function autoLink(html, seen = new Set()) {
  const re = autoRe();
  const parts = html.split(/(<code>[\s\S]*?<\/code>|<a [\s\S]*?<\/a>|<[^>]+>)/g);
  return parts
    .map((seg) => {
      if (!seg || seg.startsWith('<')) return seg;
      return seg.replace(re, (m, pre, word, suffix) => {
        const t = AUTO_MAP.get(word.toLocaleLowerCase('tr'));
        if (!t || seen.has(t.id)) return m;
        seen.add(t.id);
        return `${pre}<a class="gl-term" data-term="${t.id}" tabindex="0">${word}${suffix}</a>`;
      });
    })
    .join('');
}
