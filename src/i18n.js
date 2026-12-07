// Dil desteği (Türkçe / İngilizce).
// Arayüz Türkçe yazılmıştır; İngilizce seçildiğinde DOM'daki metin düğümleri ve
// title/aria-label/placeholder öznitelikleri sözlükten çevrilir. Yeni eklenen
// düğümler MutationObserver ile otomatik çevrilir. Sözlükte bulunmayan (ör. içinde
// sayı geçen) dinamik iletiler Türkçe kalır.
import { allParts, CATEGORIES } from './parts/index.js';

const KEY = 'devre3b.lang';

const PART_EN = {
  hc02: 'NOR gate (74HC02)', hc14: 'Schmitt-trigger inverter (74HC14)', hc10: '3-input NAND (74HC10)', hc11: '3-input AND (74HC11)', hc27: '3-input NOR (74HC27)',
  cd4001: 'NOR gate (CD4001)', cd4011: 'NAND gate (CD4011)', cd4069: 'NOT gate (CD4069)', cd4070: 'XOR gate (CD4070)', cd4071: 'OR gate (CD4071)', cd4081: 'AND gate (CD4081)', cd4093: 'Schmitt NAND (CD4093)',
  lm741: 'Op-amp (µA741)', tl072: 'JFET op-amp (TL072, dual)', lm324: 'Op-amp (LM324, quad)', lm393: 'Comparator (LM393, dual)', lm339: 'Comparator (LM339, quad)', mcp6002: 'Rail-to-rail op-amp (MCP6002)', lm386: 'Audio amplifier (LM386)',
  lm7809: '9 V regulator (L7809)', lm7812: '12 V regulator (L7812)', l78l05: '5 V small regulator (78L05)', lp2950: '3.3 V LDO (LP2950-3.3)', lm2940: '5 V LDO (LM2940)', tl431: 'Adjustable reference (TL431)',
  scr: 'Thyristor (SCR, 2N5060)', triac: 'Triac (BT136)', tvs: 'TVS diode (P6KE, bidirectional)', mov: 'Varistor (MOV, 07D)', photodiode: 'Photodiode (BPW34)', polyfuse: 'Resettable fuse (PTC, 0.5 A)',
  crystal: 'Crystal (16 MHz, HC-49)', tantalum: 'Tantalum capacitor', resnet: 'Resistor network (SIP-9, 8×10 kΩ)', ferrite: 'Ferrite bead',
  toggle: 'Toggle switch (MTS-102)', rocker: 'Rocker switch (KCD1)', microswitch: 'Micro switch (KW11, roller)', bigbutton: 'Big button (12×12 mm, capped)',
  barreljack: 'DC jack + adapter', usbc: 'USB-C power input (5 V)', lipo: 'LiPo battery (1S, 3.7 V)', term2: 'Screw terminal (2-pin, 5.08 mm)', term3: 'Screw terminal (3-pin, 5.08 mm)',
  piezo: 'Passive piezo (27 mm disc)', pump: 'Mini water pump (3–6 V)', ttmotor: 'TT gear motor (1:48)', laser: 'Laser module (KY-008, 650 nm)', peltier: 'Peltier (TEC1-12706)', electromagnet: 'Electromagnet (12 V, 2.5 kg)',
  wheelenc: 'Wheel encoder (LM393 + 20-slot disc)', linearray5: '5-channel line sensor array (TCRT5000 ×5)', sharpir: 'Sharp IR distance sensor (GP2Y0A21)', tcs34725: 'Color sensor (TCS34725, I2C)',
  lipo4s: 'LiPo battery 4S 1300 mAh (XT60)', esc: 'ESC 30 A (BLHeli_S, 5 V BEC)', bldc: 'Brushless motor + propeller (BLDC)', hx711: 'Load cell + HX711 (5 kg)',
  tcrt5000: 'Line tracking sensor (TCRT5000)', waterlevel: 'Water level sensor', mq135: 'Air quality sensor (MQ-135)', mq7: 'Carbon monoxide sensor (MQ-7)', ldrmod: 'Light sensor module (KY-018)', max4466: 'Microphone amplifier (MAX4466)', uvsensor: 'UV sensor (GY-ML8511)', adxl335: 'Accelerometer (ADXL335, analog)', flex: 'Flex sensor (2.2")', fsr: 'Force sensor (FSR402)',
  mq2: 'Gas / smoke sensor (MQ-2)', soundsensor: 'Sound sensor (KY-038)', rain: 'Rain sensor', flame: 'Flame sensor', acs712: 'Current sensor (ACS712)',
  sw420: 'Vibration sensor (SW-420)', qmc5883: 'Compass module (QMC5883L)', neo6m: 'GPS module (NEO-6M)',
  bmp280: 'Pressure & temperature sensor (BMP280)', bh1750: 'Light intensity sensor (BH1750)', hall: 'Hall magnetic sensor (A3144)', irobstacle: 'IR obstacle sensor',
  touch: 'Touch sensor (TTP223)', l298n: 'Motor driver (L298N)', relaymod: 'Relay module (5 V, 1 ch)', lm2596: 'DC-DC buck converter (LM2596)',
  tp4056: 'Li-ion charger (TP4056)', vibmotor: 'Vibration motor', fan: 'Fan (12 V)', solenoid: 'Solenoid lock (12 V)', mosfetmod: 'MOSFET driver module (IRF520)',
  trafficmod: 'Traffic light module', rgbstrip: 'RGB LED strip (12 V)', sevseg4: '4-digit 7-segment display', slidepot: 'Slide potentiometer',
  rc522: 'RFID reader (RC522)', nrf24: 'Wireless module (nRF24L01)', ds3231: 'Real-time clock (DS3231)', sdcard: 'SD card module',
  battery: 'Battery', dcsupply: 'Bench power supply', ground: 'Ground (GND)', junction: 'Junction', note: 'Note card',
  resistor: 'Resistor', potentiometer: 'Potentiometer', ldr: 'LDR (light sensor)', ntc: 'NTC thermistor',
  capacitor: 'Capacitor (ceramic)', electrolytic: 'Electrolytic capacitor', inductor: 'Inductor', fuse: 'Fuse',
  switch: 'Switch', button: 'Push button', relay: 'Relay (5 V)', lamp: 'Lamp', motor: 'DC motor', buzzer: 'Buzzer',
  ammeter: 'Ammeter', voltmeter: 'Voltmeter', solar: 'Solar panel', diode: 'Diode (1N4007)', schottky: 'Schottky diode (1N5819)',
  zener: 'Zener diode', led: 'LED', rgbled: 'RGB LED', sevenseg: '7-segment display', npn: 'NPN transistor (BC547)',
  pnp: 'PNP transistor (BC557)', nmos: 'N-MOSFET (IRLZ44N)', ne555: '555 timer', lm358: 'Op-amp (LM358, dual)',
  hc00: 'NAND (74HC00)', hc08: 'AND (74HC08)', hc32: 'OR (74HC32)', hc86: 'XOR (74HC86)', hc04: 'NOT (74HC04)',
  hc595: 'Shift register (74HC595)', lm7805: 'Regulator 7805 (5 V)', ams1117: 'Regulator AMS1117 (3.3 V)',
  pc817: 'Optocoupler (PC817)', logicprobe: 'Logic probe', servo: 'Servo motor (SG90)', lcd: 'LCD 16x2 (I2C)',
  hcsr04: 'Distance sensor (HC-SR04)', dht11: 'Temperature/humidity sensor (DHT11)', pir: 'Motion sensor (PIR)',
  neopixel: 'NeoPixel RGB LED strip', joystick: 'Joystick module', stepper: 'Stepper motor (28BYJ-48 + ULN2003)',
  soil: 'Soil moisture sensor', oled: 'OLED display 128×64 (SSD1306)', keypad: 'Keypad 4×4', encoder: 'Rotary encoder (KY-040)',
  irrecv: 'IR receiver + remote', tm1637: '4-digit display (TM1637)', max7219: 'LED matrix 8×8 (MAX7219)',
  mpu6050: 'Accelerometer/gyro (MPU6050)', hc05: 'Bluetooth module (HC-05)', funcgen: 'Function generator',
  acsource: 'AC source (mains)', transformer: 'Transformer', bridge: 'Bridge rectifier', multimeter: 'Multimeter',
  scope: 'Oscilloscope', logic8: 'Logic analyzer (8 ch)', breadboard: 'Breadboard', perfboard: 'Perfboard', stripboard: 'Stripboard', pcbkit: 'PCB kit', uno: 'Arduino Uno', nano: 'Arduino Nano',
  esp32: 'ESP32 DevKit', rpi4: 'Raspberry Pi 4', pico: 'Raspberry Pi Pico',
  spdt: 'SPDT switch', dipswitch: 'DIP switch (4×)', reed: 'Reed switch (magnetic)', tilt: 'Tilt switch (ball)', speaker: 'Speaker (8 Ω)',
  bargraph: 'LED bar graph (10)', irled: 'Infrared LED (IR, 940 nm)', phototr: 'Phototransistor', lm35: 'Temperature sensor (LM35)',
  pmos: 'P-MOSFET (IRF9540)', tip120: 'Darlington transistor (TIP120)', lm317: 'Adjustable regulator (LM317)', supercap: 'Supercapacitor (5.5 V)',
  cd4017: 'Decade counter (CD4017)', hc74: 'D flip-flop (74HC74)', l293d: 'Motor driver (L293D)',
};

const CAT_EN = {
  Kaynaklar: 'Sources', Pasif: 'Passive', 'Yarı iletken': 'Semiconductors', Entegre: 'ICs', Giriş: 'Input', Çıkış: 'Output',
  Modüller: 'Modules', Ölçü: 'Instruments', Montaj: 'Assembly', Kartlar: 'Boards', Diğer: 'Other',
};

const DICT = {
  // v1.19 robot dünyası
  'Serbest sürüş': 'Free driving',
  'Labirentin çıkışına ulaş': 'Reach the exit of the maze',
  '60 s boyunca çarpmadan dolaş (en az 5 m)': 'Drive for 60 s without hitting anything (at least 5 m)',
  'Kesişimden düz geçerek sekizi tamamla': 'Complete the figure eight, going straight through the crossing',
  'Çizgiyi kaybetmeden tur at': 'Complete a lap without losing the line',
  'Asistan': 'Assistant',
  'Yapay zekâ asistanı': 'AI assistant',
  'Yapay zekâ asistanı (Ctrl+I)': 'AI assistant (Ctrl+I)',
  'Asistana sor': 'Ask the assistant',
  '🤖 Robot dünyası': '🤖 Robot world',
  'Robot dünyası': 'Robot world',
  'Devrendeki motorlar tekerlekleri, sensörler gerçek pisti görür. Kodu değiştir, robotun nasıl davrandığını izle.': 'Your circuit’s motors drive the wheels and its sensors see the track. Change the code and watch how the robot behaves.',
  'Pist': 'Track',
  'Oval çizgi pisti': 'Oval line track',
  'Sekiz pisti': 'Figure-eight track',
  'Engel parkuru': 'Obstacle course',
  'Labirent': 'Maze',
  'Serbest alan': 'Free area',
  '↺ Baştan': '↺ Restart',
  'Takip': 'Follow',
  'Üstten': 'Top',
  'Serbest': 'Free',
  'Bağlantılar': 'Connections',
  'Sol tekerlek': 'Left wheel',
  'Sağ tekerlek': 'Right wheel',
  '⏸ Duraklat': '⏸ Pause',
  '▶ Başlat': '▶ Start',
  '🏁 Görev tamamlandı!': '🏁 Task complete!',
  'Motor ilk ucu (+) daha yüksek gerilimdeyse tekerlek ileri döner. Sensörler etiket sırasıyla yerleşir.': 'A wheel turns forward when the motor’s first (+) lead is at the higher voltage. Sensors are placed in label order.',
  'Sensör yok: robot yalnızca kodla sürülür.': 'No sensors: the robot is driven by code only.',
  'Robotlar': 'Robots',
  'Drone motoru itki test standı': 'Drone motor thrust test stand',
  'ESC kalibrasyonu ve Servo ile gaz': 'ESC calibration and throttle with Servo',
  'Drone atölyesi': 'Drone workshop',
  'Çizgi izleyen robot': 'Line-following robot',
  'Engelden kaçan robot': 'Obstacle-avoiding robot',
  'Labirent çözen robot': 'Maze-solving robot',
  'Mini sumo robotu': 'Mini sumo robot',
  'Denge robotu (ters sarkaç)': 'Self-balancing robot (inverted pendulum)',
  'Bluetooth kumandalı araba': 'Bluetooth-controlled car',
  'Joystick ile robot kol': 'Robot arm with joysticks',
  'Robot kol: ters kinematikle al-bırak': 'Robot arm: pick and place with inverse kinematics',
  "PID çizgi izleyen (5'li dizi)": 'PID line follower (5-sensor array)',
  'Enkoderle 1 m + 90° dönüş': 'Encoders: 1 m + 90° turn',
  'Tarayan radarlı engelden kaçan': 'Scanning-radar obstacle avoider',
  'Sumo ringi': 'Sumo ring',
  'Pist editörü': 'Track editor',
  '✏️ Pist editörü': '✏️ Track editor',
  'Kendi pistlerim': 'My tracks',
  'Yarış': 'Race',
  'Çizgi': 'Line',
  'Duvar': 'Wall',
  'Engel': 'Obstacle',
  'Bölge': 'Zone',
  'Rampa': 'Ramp',
  'Başlangıç': 'Start',
  'Kontrol': 'Checkpoint',
  'Hedef': 'Goal',
  'Henüz kayıtlı pist yok.': 'No saved tracks yet.',
  'Izgaraya yapış (5 cm)': 'Snap to grid (5 cm)',
  'Kesikli çizgi': 'Dashed line',
  'Skor tablosu boş: görevi bitirince süren buraya yazılır.': 'The leaderboard is empty: finish the task to record your time.',
  'Denge alanı': 'Balance area',
  'Robot kol masası': 'Robot arm table',
  'Bluetooth kumanda': 'Bluetooth remote',
  'Rakip': 'Opponent',
  'Joystick': 'Joystick',
  'Bırakınca kol ortaya döner (yaylı).': 'The stick springs back to the centre when released.',
  'Basılı tut: komut gider, bırakınca S (dur). Klavyede ok tuşları.': 'Hold to send a command; releasing sends S (stop). Arrow keys work too.',
  'Robotu başa al, programı yeniden başlat': 'Put the robot back at the start and restart the program',
  '🤖 Robot pistte deneniyor…': '🤖 Testing the robot on the track…',
  // PCB editörü
  Yüklenemedi: 'Could not load',
  'PCB tasarımı': 'PCB design',
  'PCB tasarla': 'Design PCB',
  'PCB tasarla (Gerber)…': 'Design PCB (Gerber)…',
  'PCB tasarla (Gerber)': 'Design PCB (Gerber)',
  '2B’ye dön': 'Back to 2D',
  '3B önizleme': '3D preview',
  '3B önizleme açılamadı': '3D preview could not open',
  'Alt bakır (mavi)': 'Bottom copper (blue)',
  'Araç': 'Tool',
  'Ağlar': 'Nets',
  'Bağlı ağ': 'Connected net',
  'Bu ped başka bir ağda': 'This pad is on another net',
  'Bütün ağlar bağlandı': 'All nets connected',
  'Bütün yolları ve via’ları sil': 'Delete all tracks and vias',
  'DRC sorunları var': 'There are DRC issues',
  'Devre değişti: yerleşimi koru ve yeniden yönlendir.': 'Circuit changed: keep placement and re-route.',
  'Devreni üretilebilir baskı devre kartına dönüştür: yerleştir, yönlendir, denetle, Gerber indir.': 'Turn your circuit into a manufacturable PCB: place, route, check, download Gerber.',
  'Elle yol çiz: pedden başla, tıklayarak ilerle; V katman değiştirir, Esc bitirir': 'Draw a track by hand: start at a pad, click to continue; V switches layer, Esc finishes',
  'Gerber indir (.zip)': 'Download Gerber (.zip)',
  'Kart 100×100 mm içinde: çoğu üretici 5 adet 2 katlı kartı birkaç dolara basar (kargo hariç, tahmini).': 'Board within 100×100 mm: most fabs make 5 two-layer boards for a few dollars (shipping excluded, estimate).',
  'Kart 100×100 mm’den büyük: üretim fiyatı belirgin artar; parçaları sıkıştırmayı dene.': 'Board larger than 100×100 mm: price rises noticeably; try packing the parts tighter.',
  'Karta yerleştirilecek parça yok (breadboard ve ölçü aletleri karta girmez).': 'No parts to place (breadboards and instruments are not placed on the board).',
  'Kartı sığdır': 'Fit board',
  'Katman': 'Layer',
  'Kısa devre olur.': 'That would be a short circuit.',
  'Lehim maskesi': 'Solder mask',
  'Otomatik yerleştir': 'Auto-place',
  'Otomatik yönlendir': 'Auto-route',
  'Parça / ped': 'Part / pad',
  'Parçalar yeniden yerleştirildi. Şimdi “Otomatik yönlendir”.': 'Parts re-placed. Now “Auto-route”.',
  'Parçaları bağlantılarına göre yeniden yerleştir': 'Re-place parts by their connections',
  'Parçanın bağlı olduğu ağların yolları silindi: yeniden yönlendir.': 'Tracks of the part’s nets were removed: re-route.',
  'Parçayı sürükle, R ile döndür. Yolu seçip Delete ile sil. Tekerlek: yakınlaştır, boş alanı sürükle: kaydır.': 'Drag a part, R rotates. Select a track and press Delete. Wheel: zoom, drag empty area: pan.',
  'Sarı kesikli çizgiler bağlanamayanlar: parçaları aralayıp yeniden dene ya da elle çiz.': 'Yellow dashed lines could not be routed: spread the parts and retry, or draw by hand.',
  'Seç / taşı (parçayı sürükle, R ile döndür)': 'Select / move (drag a part, R rotates)',
  'Sorun yok: kart üretime hazır.': 'No issues: the board is ready to manufacture.',
  'Tasarım kuralı denetimi (DRC)': 'Design rule check (DRC)',
  'Yeniden yönlendir': 'Re-route',
  'Yine de Gerber indirilsin mi?': 'Download Gerber anyway?',
  'Yol bir pedden başlamalı (bağlantısı olan bir pede tıkla).': 'A track must start at a pad (click a connected pad).',
  'Yol uzunluğu': 'Track length',
  'Yol çiz': 'Draw track',
  'Yol çiz: bir pedden başla, tıklayarak köşe ekle; aynı ağın pedine tıklayınca biter. V: katman değiştir (via), Esc: bitir.': 'Draw track: start at a pad, click to add corners; ends on a pad of the same net. V: switch layer (via), Esc: finish.',
  'Yolları sil': 'Delete tracks',
  'Yönlendiriliyor…': 'Routing…',
  'Yönlendirme': 'Routing',
  'ağ bağlandı': 'nets connected',
  'sorun': 'issues',
  'temiz': 'clean',
  'Önce bir parça seç.': 'Select a part first.',
  'Üreticiye (JLCPCB, PCBWay …) yüklenebilir Gerber + delik dosyaları': 'Gerber + drill files ready to upload to a fab (JLCPCB, PCBWay …)',
  'Üst bakır (kırmızı)': 'Top copper (red)',
  'İki katmanlı otomatik yönlendirme': 'Two-layer auto-routing',
  'İkisi': 'Both',
  '🟩 PCB tasarla': '🟩 Design PCB',
  '13.6 Kendi PCB’ni tasarla': '13.6 Design your own PCB',
  'Telefon sensörleri': 'Phone sensors',
  'Telefonun sensörünü kullan': 'Use the phone sensor',
  'Telefon sensörünü bırak': 'Release the phone sensor',
  'bu cihazda olmayabilir': 'may not be available on this device',
  'izin isteniyor…': 'requesting permission…',
  bağlı: 'connected',
  'izin yok': 'no permission',
  kullanılamıyor: 'unavailable',
  kapalı: 'off',
  yok: 'n/a',
  Eğim: 'Tilt',
  Sallama: 'Shake',
  Pusula: 'Compass',
  Mikrofon: 'Microphone',
  'Işık (kamera)': 'Light (camera)',
  'Konum (GPS)': 'Location (GPS)',
  Dokunma: 'Touch',
  'Görüntü kalitesi': 'Graphics quality',
  Yüksek: 'High',
  Dengeli: 'Balanced',
  'Pil tasarrufu': 'Battery saver',
  'Otomatik': 'Automatic',
  'Görüntü kalitesi (Otomatik: kare hızı düşünce kendiliğinden düşer; elle seçersen sabit kalır)': 'Graphics quality (Automatic lowers itself when the frame rate drops; a manual choice stays fixed)',
  'Güvenlik modu açık: gerçek hayattaki tehlikeler uyarılır.': 'Safety mode on: real-world hazards are flagged.',
  'Güvenlik modu kapalı.': 'Safety mode off.',
  'Güvenlik modu: gerçek hayattaki tehlikeleri uyar': 'Safety mode: warn about real-world hazards',
  '🛡 Güvenlik': '🛡 Safety',
  Tehlike: 'Danger',
  Dikkat: 'Caution',
  Bilgi: 'Info',
  Gerçekte: 'In real life',
  Önlem: 'Prevention',
  'Güncelleme indiriliyor': 'Downloading update',
  'hazır — yeniden başlat': 'ready — restart',
  'Yeni sürüm': 'New version',
  'Güncelleme hazır': 'Update ready',
  'Üst çubuktaki düğmeyle yeniden başlatabilirsin.': 'Use the button in the top bar to restart.',
  Güncelsin: 'You are up to date',
  'Güncelleme denetlenemedi.': 'Could not check for updates.',
  'Yeniden başlat ve güncelle': 'Restart and update',
  'Güncellemeleri denetle': 'Check for updates',
  'Güncellemeler denetleniyor…': 'Checking for updates…',
  'Yeni sürüm arka planda indiriliyor; bitince yeniden başlatman istenecek.': 'The new version is downloading in the background; you will be asked to restart when done.',
  'Tıkla: uygulama kapanır, güncellenir ve yeniden açılır. (Kapatırken de kendiliğinden kurulur.)': 'Click: the app closes, updates and reopens. (It also installs automatically when you quit.)',
  'Taşınabilir sürüm kendini güncelleyemez: tıkla, yeni sürümü indir ve eskisinin yerine kullan.': 'The portable version cannot update itself: click to download the new version and use it instead.',
  'Komut, parça veya proje ara…': 'Search commands, parts or projects…',
  Komutlar: 'Commands',
  kapat: 'turn off',
  aç: 'turn on',
  Paneller: 'Panels',
  'Parça ekle': 'Add part',
  'projesi yüklendi.': 'project loaded.',
  'Ara…': 'Search…',
  'Komut paleti: komut, parça veya proje ara (Ctrl+K)': 'Command palette: search commands, parts or projects (Ctrl+K)',
  'Sonuç yok': 'No results',
  'IoT ve güç': 'IoT & power',
  // v1.6 projeler
  '📁 Projeler': '📁 Projects', 'Proje ara… (ör. servo, sensör, motor)': 'Search projects… (e.g. servo, sensor, motor)', Tümü: 'All', Kolay: 'Easy', Orta: 'Medium', İleri: 'Advanced',
  'Tüm kartlar': 'All boards', Kartsız: 'No board', '☆ Favoriler': '☆ Favorites', '★ Favoriler': '★ Favorites', 'Yalnızca favoriler': 'Favorites only', 'Son açılanlar': 'Recently opened',
  '⭐ Projelerim': '⭐ My projects', '＋ Mevcut devreyi kaydet': '＋ Save current circuit', 'Kurduğun devreleri buraya kaydet; tek tıkla geri aç. (Bu cihazda saklanır.)': 'Save the circuits you build here and reopen them with one click. (Stored on this device.)',
  'Aç': 'Open', '🧭 Rehberli': '🧭 Guided', 'Ayrıntılar': 'Details', 'Favorilere ekle': 'Add to favorites', 'Favorilerden çıkar': 'Remove from favorites', 'Bu projede öğrenirsin': 'In this project you learn',
  'Malzeme listesi': 'Bill of materials', kodlu: 'with code', 'Bu filtreyle proje bulunamadı.': 'No projects match this filter.', 'Adım adım kendin kur (rehberli)': 'Build it yourself step by step (guided)',
  // v1.6 dersler
  'Devam et': 'Continue', Başla: 'Start', Sıradaki: 'Up next', 'Tebrikler! Bu ders tamamlandı.': 'Congratulations! Lesson completed.', İlerleme: 'Progress',
  'Sensörler ve modüller': 'Sensors and modules', 'Haberleşme ve IoT': 'Communication and IoT', 'Güç elektroniği': 'Power electronics', 'Devre tasarımı': 'Circuit design', 'Mini projeler': 'Mini projects',
  'Her ders:': 'Each lesson:', '(simülasyon kontrol eder) →': '(the simulation checks it) →',
  // v1.4 stüdyo arayüzü
  Alan: 'Area', 'Alan seç': 'Area select', 'Alan seç: sürükleyerek birden çok parçayı seç (4)': 'Area select: drag to select several parts (4)',
  'Tümünü seç': 'Select all', 'Tüm parçaları seç (Ctrl+A)': 'Select all parts (Ctrl+A)', 'Seçilenleri döndür (R)': 'Rotate selection (R)',
  'Seçilenleri sil (Del)': 'Delete selection (Del)', 'Seçimi kaldır (Esc)': 'Clear selection (Esc)', 'parça seçili': 'parts selected', Seçim: 'Selection',
  'Alan seç: parmağını ya da fareyi sürükleyerek kutu çiz; içindeki parçalar seçilir. Dokunarak parça ekle/çıkar, sonra Sil.': 'Area select: drag a box with your finger or mouse; parts inside get selected. Tap to add/remove a part, then Delete.',
  'Aç… (Ctrl+O)': 'Open… (Ctrl+O)', 'Yeniden adlandır': 'Rename', 'Hazır projeler': 'Example projects', 'Fotoğraftan devre kur': 'Build circuit from photo',
  'Proje: yeni, aç, kaydet, yeniden adlandır': 'Project: new, open, save, rename', 'Adsız devre': 'Untitled circuit', 'Devrenin adı': 'Circuit name',
  Düzenle: 'Edit', 'Simüle Et': 'Simulate', 'Çalışma kipi': 'Work mode', 'Düzenle: simülasyon durur, parçaları rahatça kur': 'Edit: simulation stops, build freely',
  'Simüle et: devre çalışır, butonlara bas, ölç': 'Simulate: the circuit runs, press buttons, measure', Çalıştır: 'Run', Duraklat: 'Pause',
  'Simülasyonu duraklat (Boşluk)': 'Pause simulation (Space)', 'Simülasyonu çalıştır (Boşluk)': 'Run simulation (Space)', Güncelleme: 'Update', 'Yeni sürüm hazır': 'New version ready',
  Görünüm: 'View', 'Açık / koyu': 'Light / dark', '🛡 Güvenlik modu': '🛡 Safety mode', 'Ekran görüntüsü': 'Screenshot', Ayarlar: 'Settings', Yardım: 'Help',
  'Nasıl kullanılır?': 'How to use?', 'Nasıl kullanılır': 'How to use', Özellikler: 'Properties', Seç: 'Select', Not: 'Note', Sil: 'Delete', Döndür: 'Rotate',
  'Paneller ve araçlar': 'Panels and tools', 'Çizim araçları': 'Drawing tools', 'Seçili parçayı döndür (R)': 'Rotate selected part (R)', 'Not kartı ekle': 'Add note card',
  'Seçiliyi sil (Del)': 'Delete selection (Del)', 'Seçili parça ve devre analizi': 'Selected part and circuit analysis',
  'Hesaplayıcılar, sözlük, formül kartları, telefon sensörleri': 'Calculators, glossary, formula cards, phone sensors',
  '3B görünüm': '3D view', '3B': '3D', 'Seçili parçaya odaklan': 'Focus on selected part', Uzaklaş: 'Zoom out', Yakınlaş: 'Zoom in', 'Tam ekran': 'Full screen',
  Kod: 'Code', 'Kod ·': 'Code ·', 'Kod düzenleyicide aç': 'Open in code editor', 'Kodu düzenlemek için tıkla': 'Click to edit the code', 'Gerçek karta yükle': 'Upload to real board',
  'Programı baştan başlat': 'Restart the program', 'Canlı Ölçümler': 'Live Measurements', Kanal: 'Channel', 'Ölçüm kanalı': 'Measurement channel', 'Gerilim grafiği': 'Voltage plot',
  Gerilim: 'Voltage', Frekans: 'Frequency', Analiz: 'Analysis', çalışıyor: 'running', sönük: 'off', yarım: 'half',
  'Parça ara': 'Search parts', 'Parça ara (örn. LED, direnç, Arduino…)': 'Search parts (e.g. LED, resistor, Arduino…)', 'Parça ara… (ör. LED, Arduino, direnç)': 'Search parts… (e.g. LED, Arduino, resistor)',
  'Geri kaydır': 'Scroll back', 'İleri kaydır': 'Scroll forward', 'Tıkla: görünümün ortasına ekler. Sürükle: sahnede istediğin yere bırak.': 'Click: adds to the middle of the view. Drag: drop it anywhere on the bench.',
  Kondansatör: 'Capacitor', 'Elektrolitik kondansatör': 'Electrolytic capacitor', 'Mesafe sensörü': 'Distance sensor', 'Sıcaklık/nem sensörü': 'Temperature/humidity sensor', 'Röle modülü': 'Relay module',
  // üst menü ve sekmeler
  'Devreni kur, kodla, 3B olarak oyna.': 'Build, code and play with circuits in 3D.',
  Malzemeler: 'Parts', Oluştur: 'Create', Projeler: 'Projects', Dersler: 'Lessons', 'Devre oluştur': 'Create circuit',
  'Yeni boş devre': 'New empty circuit', Yeni: 'New', Kaydet: 'Save', 'Devre aç (Ctrl+O)': 'Open circuit (Ctrl+O)',
  'Devreyi kaydet (Ctrl+S)': 'Save circuit (Ctrl+S)', 'Geri al (Ctrl+Z)': 'Undo (Ctrl+Z)', 'Yinele (Ctrl+Y)': 'Redo (Ctrl+Y)',
  'Seç / Taşı': 'Select / Move', 'Seç ve taşı (1)': 'Select and move (1)', Kablo: 'Wire', 'Kablo çek (2)': 'Draw wire (2)',
  Ölç: 'Measure', 'Voltmetre probu (3)': 'Voltmeter probe (3)', 'Simülasyonu duraklat / sürdür': 'Pause / resume simulation',
  'Simülasyon hızı': 'Simulation speed', 'Simülasyonu sıfırla (kondansatörler boşalır, programlar yeniden başlar)': 'Reset simulation (capacitors discharge, programs restart)',
  Akım: 'Current', Etiket: 'Labels', 'Gerilim rengi': 'Voltage colors', Ses: 'Sound', 'Görünümü sığdır (F)': 'Fit view (F)',
  Şema: 'Schematic', '2B şema görünümü (Tab)': '2D schematic view (Tab)', 'Ekran görüntüsü kaydet': 'Save screenshot',
  'Dışa aktar': 'Export', 'Şema (SVG)': 'Schematic (SVG)', 'Şema + malzeme listesi (PDF)': 'Schematic + bill of materials (PDF)',
  'SPICE netlist (.cir)': 'SPICE netlist (.cir)', 'Açık / koyu tema': 'Light / dark theme', Araçlar: 'Tools', Tesisat: 'Wiring', 'İç aydınlatma ve tesisat': 'Lighting and wiring', 'İç aydınlatma ve elektrik tesisatı hesapları': 'Interior lighting and electrical wiring calculations',
  Cihazlar: 'Devices', 'Cihazlar nasıl çalışır?': 'How do devices work?', 'Ev aletleri': 'Home appliances', 'Kişisel elektronik': 'Personal electronics', Kategori: 'Category', 'Güvenlik ve bina': 'Safety and building', 'Enerji ve ulaşım': 'Energy and transport',
  'Evdeki ve cebindeki cihazların içinde hangi elektronik parçalar var, nasıl birlikte çalışıyorlar? Bir cihaz seç; çoğunun sadeleştirilmiş devresini simülatörde açıp deneyebilirsin.': 'Which electronic parts are inside the devices at home and in your pocket, and how do they work together? Pick a device; most have a simplified circuit you can open and try in the simulator.',
  'Cihaz ya da parça ara… (ör. buzdolabı, röle)': 'Search devices or parts… (e.g. fridge, relay)', 'Aramana uyan cihaz yok.': 'No device matches your search.', simülasyon: 'simulation',
  'Simülatörde aç': 'Open in simulator', 'Benzer devreyi aç': 'Open a similar circuit', 'Tüm cihazlar': 'All devices', 'Blok şeması': 'Block diagram',
  'İçindeki elektronik parçalar': 'Electronic parts inside', 'İçindeki parçalarda göster': 'Show among the parts inside', Güvenlik: 'Safety', 'Biliyor muydun?': 'Did you know?',
  'Son çalışman otomatik kaydedildi. Geri yüklensin mi?': 'Your last work was autosaved. Restore it?', 'Geri yükle': 'Restore', Yoksay: 'Dismiss',
  'Boş tezgâh': 'Empty bench', Soldan: 'Drag', '’i sahneye sürükle,': ' from the left onto the bench,', '’den hazır bir devre aç ya da': ' to open a ready circuit, or use the',
  'formunu kullan.': 'form.',
  // sağ panel
  'Seçili parça': 'Selected part', 'Bir parçaya ya da kabloya tıklayın.': 'Click a part or a wire.', 'Devre analizi': 'Circuit analysis',
  'Devre kurulduğunda hesaplamalar burada görünür.': 'Calculations appear here once the circuit is built.',
  Tarayıcı: 'Browser', MQTT: 'MQTT', Yayınla: 'Publish', Git: 'Go', Geri: 'Back', Yenile: 'Reload', Adres: 'Address', 'Kartın web sayfası': "Board's web page", 'konu (ör. ev/led)': 'topic (e.g. home/led)', mesaj: 'message', 'MQTT konusu': 'MQTT topic', 'MQTT mesajı': 'MQTT message',
  'Yükleniyor… (kart isteği handleClient() ile işleyecek)': 'Loading… (the board will handle the request in handleClient())', 'Geçersiz adres.': 'Invalid address.',
  'Bu sanal tarayıcı yalnızca simülasyondaki kartlara bağlanır (ör. 192.168.4.10). İnternete çıkmaz.': 'This virtual browser only connects to boards in the simulation (e.g. 192.168.4.10). It never goes to the internet.',
  '(henüz mesaj yok — kartta mqtt.publish(...) kullan ya da buradan yayınla)': '(no messages yet — use mqtt.publish(...) on the board or publish from here)',
  Kopyala: 'Copy', 'Seri port': 'Serial monitor', 'Seri çizici': 'Serial plotter', Metin: 'Text', Grafik: 'Plot', Pinler: 'Pins',
  Gönder: 'Send', 'Karta gönder… (Enter)': 'Send to board… (Enter)', 'Seri porta gönderilecek metin': 'Text to send to the serial port',
  'Satır sonu': 'Line ending', 'Yeni satır': 'Newline', Yok: 'None', 'Kodu düzenle': 'Edit code', 'Kodu göster': 'Show code',
  'Hata ayıklayıcı': 'Debugger', 'Devam (F8)': 'Continue (F8)', 'Adım (F10)': 'Step (F10)', Durdu: 'Paused', 'Kesme noktalarını sil': 'Clear breakpoints',
  'Mantık analizörü': 'Logic analyzer', 'Zamanlama diyagramı': 'Timing diagram', 'Osiloskop ekranı': 'Oscilloscope screen',
  'Frekans taraması (Bode)': 'Frequency sweep (Bode)', 'Bode grafiği': 'Bode plot',
  'Sarı: HIGH, gri: LOW. Kod ile üretilen hızlı darbeler (ör. shiftOut) zaman ekseninde ayrı ayrı görünür.': 'Yellow: HIGH, grey: LOW. Fast pulses produced by code (e.g. shiftOut) show up separately on the time axis.',
  'Nasıl oynanır?': 'How to play?', 'Kısayollar:': 'Shortcuts:', 'Parçayı sürükle': 'Drag a part', 'Boş alanda sürükle': 'Drag on empty space',
  'Sağ tık': 'Right click', Tekerlek: 'Wheel', ': kamerayı döndür.': ': rotate camera.', ': kaydır.': ': pan.', ': yakınlaş.': ': zoom.',
  'Butona basılı tut': 'Hold a button', 'anahtara iki kez tıkla': 'click a switch twice', Boşluk: 'Space', 'duraklat.': 'pause.',
  'döndür,': 'rotate,', 'sil,': 'delete,', 'iptal,': 'cancel,', 'geri al/yinele,': 'undo/redo,', 'kopyala/yapıştır/çoğalt,': 'copy/paste/duplicate,',
  'araçlar,': 'tools,', '2B şema,': '2D schematic,', ': kartı seç →': ': select the board →',
  ': taşı. Breadboard deliklerine bırakınca bacaklar otomatik takılır.': ': move. Dropping onto breadboard holes inserts the legs automatically.',
  ': iki uca (metal uç, delik veya pin) tıkla. Boş yere tıklarsan köşe noktası oluşur.': ': click two ends (metal tip, hole or pin). Clicking empty space creates a corner point.',
  ': osiloskop, multimetre ve sinyal jeneratörü Malzemeler › Ölçü’de. Osiloskobu seçince büyük ekran açılır.': ': the oscilloscope, multimeter and function generator are under Parts › Instruments. Selecting the scope opens a large screen.',
  '. Arduino C, Raspberry Pi/Pico Python.': '. Arduino C, Raspberry Pi/Pico Python.',
  // oluştur formu
  'Güç kaynağı': 'Power supply', 'Gerilim (V)': 'Voltage (V)', 'İç direnç (Ω)': 'Internal resistance (Ω)', 'Devreye anahtar ekle': 'Add a switch to the circuit',
  'Bağlantı şekli': 'Topology', Seri: 'Series', Paralel: 'Parallel', Karma: 'Mixed', Bileşenler: 'Components', '+ Bileşen ekle': '+ Add component',
  'Devreyi oluştur': 'Build circuit', Ölçüm: 'Measurement',
  'Hazır projeler breadboard üzerinde kurulu gelir. Kartlı projelerde kod hazırdır; kartı seçip': 'Ready projects come assembled on a breadboard. Board projects include code; select the board and use',
  'ile değiştirebilirsin.': 'to change it.',
  // özellik paneli
   Güç: 'Power', Besleme: 'Supply', Çoğalt: 'Duplicate', 'Kabloyu sil': 'Delete wire',
  'Bükümleri kaldır': 'Remove bends', 'Yenisiyle değiştir': 'Replace with new',
  'Kabloya çift tıklayarak büküm noktası ekle; sarı tutamakları sürükle, seçili tutamağı Del ile sil.': 'Double-click a wire to add a bend; drag the yellow handles, press Del to remove the selected one.',
  'Seçili parçalardan birini sürükleyerek grubu taşı. Shift+tık ile seçime ekle/çıkar, Shift+sürükle ile kutu seç.': 'Drag any selected part to move the group. Shift+click adds/removes, Shift+drag box-selects.',
  'Pil modeli': 'Battery model', Özel: 'Custom', 'İç direnç': 'Internal resistance', 'Gerçekçi boşalma': 'Realistic discharge', 'Pil kapasitesi': 'Battery capacity',
  'Kağıt rengi': 'Paper color', 'Yazı rengi': 'Text color', 'Yazı boyutu': 'Text size', 'Kart boyu': 'Card size', Hizalama: 'Alignment', 'Otomatik sığdır': 'Auto fit',
  Sola: 'Left', Ortaya: 'Center', Geniş: 'Wide', Şeftali: 'Peach', Lavanta: 'Lavender', Turkuaz: 'Teal', Nane: 'Mint', 'Siyah (karatahta)': 'Black (chalkboard)', 'Kraft (kahve kağıt)': 'Kraft paper', 'Koyu gri': 'Charcoal',
  Renk: 'Color', Sarı: 'Yellow', Mavi: 'Blue', Yeşil: 'Green', Pembe: 'Pink', Kırmızı: 'Red', Turuncu: 'Orange', Beyaz: 'White',
  Direnç: 'Resistance', 'Standart değer': 'Standard value', 'Anma gücü': 'Power rating', Tolerans: 'Tolerance', Konum: 'Position',
  'Toplam direnç': 'Total resistance', 'Ortam ışığı': 'Ambient light', Sıcaklık: 'Temperature', 'Dayanma gerilimi': 'Voltage rating',
  Endüktans: 'Inductance', 'Sargı direnci': 'Winding resistance', 'Atma akımı': 'Trip current', 'Sigortayı değiştir': 'Replace fuse',
  Kapalı: 'Closed', 'Anahtarı aç': 'Open switch', 'Anahtarı kapat': 'Close switch', 'Basılı tut': 'Hold down', 'Ampulü değiştir': 'Replace lamp',
  'Güneş ışığı': 'Sunlight', 'Panel gücü': 'Panel power', 'Açık devre gerilimi': 'Open-circuit voltage', 'Zener gerilimi': 'Zener voltage',
  'LED’i değiştir': 'Replace LED', 'I2C adresi': 'I2C address', Boyut: 'Size', 'Engel mesafesi': 'Obstacle distance', Nem: 'Humidity',
  'Hareket var': 'Motion detected', 'Tutma süresi': 'Hold time', 'LED sayısı': 'LED count', Biçim: 'Shape', Şerit: 'Strip', Halka: 'Ring',
  'X ekseni': 'X axis', 'Y ekseni': 'Y axis', 'Kola bas (SW)': 'Press stick (SW)', 'Düğmeye bas (SW)': 'Press knob (SW)', 'X eğimi': 'X tilt',
  'Y eğimi': 'Y tilt', Dalga: 'Waveform', Sinüs: 'Sine', Kare: 'Square', Üçgen: 'Triangle', Testere: 'Sawtooth',
  'Genlik (tepe)': 'Amplitude (peak)', 'DC kayma': 'DC offset', 'Görev oranı': 'Duty cycle', 'Gerilim (RMS)': 'Voltage (RMS)', 'Sarım oranı (Ns/Np)': 'Turns ratio (Ns/Np)',
  Kademe: 'Range', 'Zaman / bölme': 'Time / div', 'CH1 V / bölme': 'CH1 V / div', 'CH2 V / bölme': 'CH2 V / div',
  'Program çalışıyor': 'Program running', 'Program hatası': 'Program error', Adet: 'Qty', Parça: 'Part', Değer: 'Value', Etiketler: 'Labels',
  'Birim fiyat (TL)': 'Unit price (TL)', 'Tutar (TL)': 'Amount (TL)', 'Toplam (tahmini)': 'Total (estimated)',
  'fiyatlar tahminidir, değişebilir.': 'prices are estimates and may vary.', 'Arcyra şema': 'Arcyra schematic', 'Devre şeması': 'Circuit schematic',
  'Devre boş.': 'The circuit is empty.', 'Açılır pencere engellendi.': 'Pop-up was blocked.', 'Şema boş': 'Schematic empty',
  'Arıza bul': 'Find the fault', 'Arıza bulma oyunu': 'Fault-finding game', 'Bu bozuk!': 'This one is faulty!', 'İpucu': 'Hint', 'Yeni tur': 'New round',
  'Kodu düzenle (Ctrl+Enter ile kaydet)': 'Edit code (Ctrl+Enter to save)', Kapat: 'Close', 'Kaydet ve çalıştır': 'Save and run', Örnekler: 'Examples',
  'Çoklu seçim': 'Multi-select', ': ekle/çıkar,': ': add/remove,', 'Kablo bükümü': 'Wire bends', ': kabloya çift tıkla, sarı tutamağı sürükle.': ': double-click a wire, drag the yellow handle.',
  'Hata ayıklama': 'Debugging', ': kod düzenleyicide satır numarasına tıkla (kesme noktası),': ': click a line number in the code editor (breakpoint),', adım: 'step', devam: 'continue',
  'Koyu tema': 'Dark theme', 'Açık tema': 'Light theme',
  Parçalar: 'Parts', 'Çözüm OK': 'Solved OK', Çözülemedi: 'Not solvable', 'Kaynak yok': 'No source', 'Bu devrede programlanabilir kart yok.': 'This circuit has no programmable board.', 'Arduino, ESP32 ya da Pico eklersen kodu burada görür ve düzenlersin. Ölçümler için Ölçüm sekmesine geç.': 'Add an Arduino, ESP32 or Pico to see and edit its code here. Switch to the Measure tab for readings.', Yakınsamadı: 'Not converged', Yavaşlatıldı: 'Slowed down',
  'Dışa aktar…': 'Export…', 'Akım animasyonu': 'Current animation', 'Parça etiketleri': 'Part labels', 'Kabloları gerilime göre renklendir': 'Color wires by voltage',
   'Simülasyon zamanı': 'Simulation time', 'Çözücü durumu': 'Solver status',
  'Teknik bilgi kartı': 'Datasheet', 'Teknik değerler': 'Specifications', 'Nasıl çalışır?': 'How it works', 'Tipik kullanım': 'Typical use',
   '📷 Kendi devreni fotoğraftan kur': '📷 Build your circuit from a photo', '📷 Fotoğraftan devre kur': '📷 Build circuit from photo',
  '🖼 Fotoğraf seç': '🖼 Choose photo', '📐 Köşeleri işaretle': '📐 Mark corners', '⚡ Devreyi kur': '⚡ Build circuit', '+ Parça': '+ Part', '+ Kablo': '+ Wire',
  '🤖 Claude ile tanı': '🤖 Recognize with Claude', '🔌 Gerçek karta yükle': '🔌 Upload to real board', '⬆ Derle ve yükle': '⬆ Compile and upload',
  '🧪 Yalnızca derle': '🧪 Compile only', '💾 .ino kaydet': '💾 Save .ino', '💾 .ino indir': '💾 Download .ino', 'Nasıl bağlarım?': 'How do I connect?', 'Tasarım görevleri': 'Design challenges', 'Görevi başlat': 'Start challenge', Değerlendir: 'Evaluate', 'Rehberi bitir': 'End guide',
  'Arduino ile programlama': 'Programming with Arduino', 'Beceri haritası': 'Skill map', 'Başarılar ve beceri haritası': 'Achievements and skill map',
  'Kod düzenleyiciyi aç': 'Open code editor', 'Çözümü göster': 'Show solution', 'Bu kodu karta yükle': 'Load this code to the board', '📖 Sözlük': '📖 Glossary', '🧾 Formül kartları': '🧾 Formula cards', '📈 Veri analizi': '📈 Data analysis', 'Veri analizi ve grafik çizici': 'Data analysis and graph plotter',
  'Ölç, kaydet, grafiğini çiz ve formülünü bul.': 'Measure, record, plot and find the formula.', '↔ Değer taraması': '↔ Value sweep', '⏱ Zamanla': '⏱ Over time', '✋ Elle': '✋ Manual',
  'Başlat': 'Start', 'Tüm parçalar': 'All parts', 'Ölçümler': 'Measurements', 'Hazır': 'Ready', 'Çalışıyor': 'Running', 'Hata': 'Error', 'parça': 'parts', 'Daha fazla': 'More', 'Geri Al': 'Undo', 'Görünümü sığdır': 'Fit view', 'Simülasyonu sıfırla': 'Reset simulation', 'Komut paleti': 'Command palette', 'Yinele': 'Redo', 'Ön': 'Front', 'Arka': 'Back', 'Sağ': 'Right', 'Sol': 'Left', 'Üst': 'Top', 'Alt': 'Bottom', 'Görünüm: bir yüze dokun': 'View: tap a face', 'Lehim istasyonu': 'Soldering station', 'Ayar': 'Set', 'Uç sıcaklığı': 'Tip temperature', 'Havya': 'Iron', 'Pompa': 'Pump', 'Fitil': 'Wick', 'Flux': 'Flux', 'Şerit kes': 'Cut strip', 'Lehim': 'Solder', 'Uç': 'Tip', 'Keski (kalın)': 'Chisel (wide)', 'Konik (ince)': 'Conical (fine)', 'Ped': 'Pad', 'Bacak': 'Lead', 'Tel ver': 'Feed solder', 'basılı tut · S': 'hold · S', 'Küçült': 'Collapse', 'Kart': 'Board', 'Kartta henüz eklem yok.': 'No joints on the board yet.', 'Gerçek havyada güvenlik': 'Real soldering safety', 'İyi eklem': 'Good joint', 'Soğuk eklem': 'Cold joint', 'Az lehim': 'Too little solder', 'Fazla lehim': 'Too much solder', 'Lehim köprüsü': 'Solder bridge', 'Kalkmış ped': 'Lifted pad', 'Lehimsiz': 'Unsoldered',
  'Pede/bacağa basılı tut → 1–2 sn ısıt → tel ver → teli çek → havyayı kaldır.': 'Hold on the pad/lead → heat 1–2 s → feed solder → remove solder → lift the iron.',
  'Pede/bacağa basılı tut → 1–2 sn ısıt → tel ver (S, sağ tık ya da “Tel ver”) → teli çek → havyayı kaldır.': 'Hold on the pad/lead → heat 1–2 s → feed solder (S, right-click or “Feed solder”) → remove solder → lift the iron.',
  'Bir parmakla pede/bacağa basılı tut → 1–2 sn ısıt → diğer başparmakla “Tel ver”e bas → önce teli, sonra parmağını kaldır.': 'Hold one finger on the pad/lead → heat 1–2 s → press “Feed solder” with your other thumb → release the solder first, then lift your finger.',
  'Ekleme parmağınla basılı tut (lehim erir), parmağını kaldırınca pompa lehimi çeker.': 'Hold your finger on the joint (solder melts); lift it and the pump sucks the solder.',
  'Ekleme basılı tut: fitil ısınır, eriyen lehim örgüye çekilir (köprüleri temizler).': 'Hold on the joint: the wick heats and molten solder wicks into the braid (clears bridges).',
  'Eklem üzerine tıkla: flux oksidi çözer, soğuk eklemi düzeltmeyi kolaylaştırır.': 'Click a joint: flux removes oxide and makes fixing cold joints easier.',
  'Ekleme dokun: flux oksidi çözer, soğuk eklemi düzeltmeyi kolaylaştırır.': 'Tap a joint: flux removes oxide and makes fixing cold joints easier.',
  'Şeritli pertinaksta bir deliğe tıkla: şerit o noktada kesilir (tekrar tıkla: geri al).': 'Click a stripboard hole to cut the strip there (click again to undo).',
  'basılı tut': 'hold', 'Tel ver (basılı tut)': 'Feed solder (hold)',
  'Eklemi basılı tutarak erit, bırakınca pompa lehimi çeker.': 'Hold to melt the joint; on release the pump sucks the solder.',
  'Fitili ekleme koy, havyayla bastır: eriyen lehim örgüye çekilir (köprüleri temizler).': 'Press the wick on the joint with the iron: molten solder wicks into the braid (clears bridges).',
  'Eklem üzerine dokun: flux oksidi çözer, soğuk eklemi düzeltmeyi kolaylaştırır.': 'Tap a joint: flux removes oxide and makes fixing cold joints easier.',
  'Şeritli pertinaksta bir deliğe dokun: şerit o noktada kesilir (tekrar dokun: geri al).': 'Tap a stripboard hole to cut the strip there (tap again to undo).',
  'Havyayı bir kartın pedine ya da karttaki bir bacağa dayayın.': 'Touch the iron to a board pad or a lead on the board.',
  'Şerit kesici yalnız şeritli pertinakste kullanılır.': 'The strip cutter only works on stripboard.',
  'Havya henüz ısınmadı: uç sıcaklığı erime noktasının altında.': 'The iron is not hot yet: tip is below the melting point.',
  'Sahnede lehimlenebilir kart yok: Montaj kategorisinden pertinaks ya da PCB kiti ekle.': 'No solderable board: add a perfboard or PCB kit from the Mounting category.', 
  'Ölçülecek büyüklükler': 'Quantities to measure', 'Değiştirilecek değer': 'Value to vary', 'Başlangıç': 'Start', 'Bitiş': 'End', 'Adım sayısı': 'Steps', 'Oturma süresi (s)': 'Settle time (s)',
  'Logaritmik adımlar': 'Logarithmic steps', '▶ Taramayı çalıştır': '▶ Run sweep', '● Kaydı başlat': '● Start recording', '■ Kaydı durdur': '■ Stop recording', 'Aralık': 'Interval', 'En fazla süre': 'Max duration',
  '＋ Ölçüm ekle': '＋ Add measurement', 'X değeri (isteğe bağlı)': 'X value (optional)', 'Eğri': 'Fit', 'Doğrusal': 'Linear', '2. derece': 'Quadratic', 'Üstel': 'Exponential',
  '⬇ CSV': '⬇ CSV', '⧉ Tabloyu kopyala': '⧉ Copy table', '🖼 Grafiği kaydet': '🖼 Save chart', '🗑 Temizle': '🗑 Clear', 'Henüz veri yok': 'No data yet', 'Soldan bir kip seç ve ölçüme başla.': 'Pick a mode on the left and start measuring.',
  'En küçük': 'Min', 'En büyük': 'Max', 'Ortalama': 'Mean', 'Sözlükte aç →': 'Open in glossary →', 'İlgili:': 'Related:',
  '🖨 Yazdır / PDF': '🖨 Print / PDF', Temel: 'Basics', 'Devre yasaları': 'Circuit laws', 'Yarı iletkenler': 'Semiconductors', Dijital: 'Digital', 'Neden?': 'Why?', '— canlı formüller': '— live formulas', 'Konuyu öğren': 'Learn the topic', '📘 Konuyu öğren': '📘 Learn the topic',
  'Direnç renk kodu': 'Resistor color code', 'LED seri direnci': 'LED series resistor', 'Gerilim bölücü': 'Voltage divider', 'Ohm ve güç çarkı': 'Ohm & power wheel',
  'RC zaman sabiti': 'RC time constant', '555 kararsız (astable)': '555 astable', 'Seri / paralel direnç': 'Series / parallel resistors', 'Pil ömrü': 'Battery life',
  'ADC ↔ gerilim': 'ADC ↔ voltage', Bant: 'Bands', 'İstenen akım': 'Desired current',
  Giriş: 'Input', 'R1 (üst)': 'R1 (top)', 'R2 (alt)': 'R2 (bottom)', 'Hedef çıkış (isteğe bağlı)': 'Target output (optional)', Kapasite: 'Capacitance',
  'Hedef frekans (isteğe bağlı)': 'Target frequency (optional)', 'Ortalama akım': 'Average current', Çözünürlük: 'Resolution', Referans: 'Reference',
  'Okunan değer': 'Reading', 'ya da gerilim': 'or voltage', 'Dirençler (virgül/boşluk ile)': 'Resistors (comma/space separated)',
  'Pin şeması': 'Pinout', Pin: 'Pin', Görev: 'Function', Model: 'Model', Tip: 'Type', Lens: 'Lens',
  // ders paneli
  'Öğretici simülasyon': 'Educational simulation', '← Dersler': '← Lessons', Konu: 'Theory', Sınav: 'Quiz', Özet: 'Summary',
  'Bu derste öğreneceklerin': 'In this lesson you will learn', 'Uygulamaya geç →': 'Go to practice →', 'Başlangıç devresini kur': 'Build the starting circuit',
  'Kontrol et': 'Check', 'Gözlemledim': 'I observed it', 'Akılda kalsın': 'Key points', 'Kendin dene': 'Try it yourself',
  'Sınavı tekrarla': 'Retake quiz', 'Sınava geç →': 'Go to quiz →', 'Özet →': 'Summary →', 'İlerlemeyi sıfırla': 'Reset progress',
  'Kur / yap': 'Build / do', 'Hesapla': 'Calculate', 'Gözlemle': 'Observe', 'Tahmin et': 'Predict',
  'Elektriğin temelleri': 'Electricity basics', 'Bileşenleri tanıyalım': 'Getting to know components',
  'Yarı iletkenler ve analog devreler': 'Semiconductors and analog circuits', 'Alternatif akım ve ölçüm': 'Alternating current and measurement',
  'Dijital elektronik ve mikrodenetleyiciler': 'Digital electronics and microcontrollers', 'Bu ders tamamlandı.': 'Lesson completed.',
  'Temel kurs': 'Core course', 'Üniversite': 'University',
  'Sıfırdan başlayıp Arduino, sensörler, güç ve lehime kadar.': 'From zero to Arduino, sensors, power and soldering.',
  'Elektrik-elektronik mühendisliği lisans konuları: devre analizi, geçici hal, AC güç, elektronik I–II, sayısal sistemler, güç elektroniği ve kontrol.': 'Undergraduate electrical engineering topics: circuit analysis, transients, AC power, electronics I–II, digital systems, power electronics and control.',
  'Geçici hal: birinci ve ikinci derece devreler': 'Transients: first- and second-order circuits',
  'AC devre analizi ve güç': 'AC circuit analysis and power', 'Elektronik I: diyot ve transistör devreleri': 'Electronics I: diode and transistor circuits',
  'Elektronik II: op-amp devreleri ve osilatörler': 'Electronics II: op-amp circuits and oscillators',
  'Sayısal sistemler, güç elektroniği ve kontrol': 'Digital systems, power electronics and control',
  'Robotik': 'Robotics', 'Drone': 'Drone',
  '20.1 Motor, tork ve robotun hızı': '20.1 Motor, torque and robot speed', '20.2 Enkoderle ölçülü sürüş': '20.2 Measured driving with encoders',
  '20.3 PID ile çizgi takibi': '20.3 Line following with PID', '20.4 Robot kol: ileri ve ters kinematik': '20.4 Robot arm: forward and inverse kinematics',
  '20.5 Denge robotu (ters sarkaç)': '20.5 Balancing robot (inverted pendulum)', '20.6 Sumo stratejisi': '20.6 Sumo strategy',
  '21.1 İtki ve pervane': '21.1 Thrust and propellers', '21.2 Motor KV, ESC ve LiPo pil': '21.2 Motor KV, ESC and LiPo battery',
  '21.3 Drone tasarım hesabı': '21.3 Drone design calculation', '21.4 Uçuş kartı ve PID ayarı': '21.4 Flight controller and PID tuning',
  '21.5 Uçuş modları': '21.5 Flight modes', '21.6 Otonom görev kodu': '21.6 Autonomous mission code',
  'Robot kol: tüm küpleri taşı': 'Robot arm: move all cubes', 'Sumo: maçı kazan': 'Sumo: win the match',
  'Denge robotu: 30 saniye ayakta': 'Balancing robot: 30 seconds upright', 'Enkoder: tam 1 metre + 90°': 'Encoder: exactly 1 metre + 90°',
  'PID çizgi: S-viraj': 'PID line: S-curve', 'Yarış: sekiz pistinde tur': 'Race: a lap of the figure-eight',
  'Drone: uzun uçuş tasarımı': 'Drone: long-endurance design', 'Drone: aşımsız PID': 'Drone: PID without overshoot',
  'Drone görevi: halka parkuru': 'Drone mission: ring course', 'Drone görevi: hassas iniş': 'Drone mission: precision landing',
  'Drone görevi: paket teslimatı': 'Drone mission: package delivery', 'Drone görevi: rüzgârlı gün': 'Drone mission: windy day',
  '🛩 Drone atölyesini aç': '🛩 Open the drone workshop', '🤖 Robot dünyasını aç': '🤖 Open the robot world',
  '“Görevi başlat” drone atölyesini görevin başlangıç tasarımıyla açar. Tasarla, ayarla ya da kodla; hazır olunca “Değerlendir”e bas.': '“Start challenge” opens the drone workshop with the starting design. Design, tune or code; press “Evaluate” when ready.',
  '“Görevi başlat” başlangıç robotunu kurar ve robot dünyasını açar. Kodu düzelt, pistte dene; hazır olunca “Değerlendir”e bas.': '“Start challenge” builds the starting robot and opens the robot world. Fix the code, try it on the track; press “Evaluate” when ready.',
};

const PATTERNS = [
  [/^Görev: (.+)$/, (m) => `Task: ${t(m[1])}`],
  [/^〰 (.+) → çizgi sensörü \((sol|sağ|orta)\)$/, (m) => `〰 ${m[1]} → line sensor (${{ sol: 'left', sağ: 'right', orta: 'middle' }[m[2]]})`],
  [/^📡 (.+) → ultrason \((ön|sağ|sol)\)$/, (m) => `📡 ${m[1]} → ultrasonic (${{ ön: 'front', sağ: 'right', sol: 'left' }[m[2]]})`],
  [/^Kart Wi-Fi'ye bağlı değil\. Simülasyondaki ağ: (.+) \(şifre: (.+)\)\.$/, (m) => `The board is not connected to Wi-Fi. Network in the simulation: ${m[1]} (password: ${m[2]}).`],
  [/^Kartın IP adresi (\S+)\. Web sunucusu başlatılmadı \(server\.begin\(\)\)\.$/, (m) => `The board's IP address is ${m[1]}. No web server started (server.begin()).`],
  [/^(\d+) parça · (\d+) düğüm · (\d+) kablo$/, (m) => `${m[1]} parts · ${m[2]} nodes · ${m[3]} wires`],
  [/^Uygulama (\d+\/\d+)$/, (m) => `Practice ${m[1]}`],
  [/^Sınav (\d+\/\d+)$/, (m) => `Quiz ${m[1]}`],
  [/^Seviye (\d+)$/, (m) => `Level ${m[1]}`],
  [/^Seviye (\d+)–(\d+) · (\d+)\/(\d+) ders$/, (m) => `Levels ${m[1]}–${m[2]} · ${m[3]}/${m[4]} lessons`],
  [/^(\d+) \/ (\d+) ders tamamlandı$/, (m) => `${m[1]} / ${m[2]} lessons completed`],
  [/^(\d+) \/ (\d+) ders tamamlandı · (\d+) seviye$/, (m) => `${m[1]} / ${m[2]} lessons completed · ${m[3]} levels`],
  [/^(\d+)\/(\d+) sınav sorusu doğru$/, (m) => `${m[1]}/${m[2]} quiz answers correct`],
  [/^Sonraki ders: (.+) →$/, (m) => `Next lesson: ${m[1]} →`],
  [/^(\d+) \/ (\d+) proje$/, (m) => `${m[1]} / ${m[2]} projects`],
  [/^(\d+) parça$/, (m) => `${m[1]} parts`],
  [/^🎓 İlgili ders: (.+) →$/, (m) => `🎓 Related lesson: ${m[1]} →`],
  [/^(\d+) parça seçili$/, (m) => `${m[1]} parts selected`],
  [/^(.+) kopyalandı\. Ctrl\+V ile yapıştır\.$/, (m) => `${m[1]} copied. Paste with Ctrl+V.`],
  [/^Kaydedildi: (.+)$/, (m) => `Saved: ${m[1]}`],
];

let current = 'tr';
let full = null;
const originals = new WeakMap();
let observer = null;

function dict() {
  if (full) return full;
  full = new Map(Object.entries(DICT));
  for (const p of allParts()) if (PART_EN[p.type]) full.set(p.name, PART_EN[p.type]);
  for (const c of CATEGORIES) if (CAT_EN[c]) full.set(c, CAT_EN[c]);
  full.set('Diğer', 'Other');
  return full;
}

/** Türkçe metni geçerli dile çevirir (bulunamazsa aynen döner). */
export function t(s) {
  if (current === 'tr' || s == null) return s;
  return en(s);
}

/** Dilden bağımsız İngilizce karşılık. */
function en(s) {
  const str = String(s);
  const d = dict();
  if (d.has(str)) return d.get(str);
  // baştaki simge/emoji ile sondaki boşlukları ayırıp çekirdeği çevir
  const m = str.match(/^([^A-Za-zÇĞİÖŞÜçğıöşü0-9+’:.]*)(.*?)(\s*)$/s);
  if (m && m[2] && d.has(m[2])) return m[1] + d.get(m[2]) + m[3];
  for (const [re, f] of PATTERNS) {
    const r = m?.[2]?.match(re);
    if (r) return m[1] + f(r) + m[3];
  }
  return str;
}

export function lang() {
  return current;
}

/** Parçanın İngilizce adı (yoksa undefined). */
export const partNameEn = (type) => PART_EN[type];

export function partName(def) {
  return current === 'en' && PART_EN[def.type] ? PART_EN[def.type] : def.name;
}

const ATTRS = ['title', 'aria-label', 'placeholder'];

function translateNode(node) {
  if (node.nodeType === 3) {
    const raw = node.nodeValue;
    if (!raw.trim()) return;
    let orig = originals.get(node);
    // kod bu düğümün metnini değiştirdiyse yeni metin özgün sayılır
    if (orig == null || (raw !== orig && raw !== en(orig))) orig = raw;
    originals.set(node, orig);
    const want = current === 'tr' ? orig : t(orig);
    if (want !== raw) node.nodeValue = want;
    return;
  }
  if (node.nodeType !== 1) return;
  const tag = node.tagName;
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'CODE' || tag === 'PRE') return;
  if (node.closest?.('.editor, .code, #serial-out, .no-i18n, svg')) return;
  for (const a of ATTRS) {
    if (!node.hasAttribute?.(a)) continue;
    const key = `data-tr-${a}`;
    const raw = node.getAttribute(a);
    let orig = node.getAttribute(key);
    if (orig == null || (raw !== orig && raw !== en(orig))) {
      orig = raw;
      node.setAttribute(key, orig);
    }
    const want = current === 'tr' ? orig : t(orig);
    if (want !== raw) node.setAttribute(a, want);
  }
  for (const ch of node.childNodes) translateNode(ch);
}

/** Dili uygular (kalıcı kaydeder) ve tüm sayfayı çevirir. */
export function setLang(l) {
  current = l === 'en' ? 'en' : 'tr';
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* depolama yok */
  }
  document.documentElement.lang = current;
  translateNode(document.body);
  if (!observer) {
    observer = new MutationObserver((muts) => {
      if (current === 'tr') return;
      observer.disconnect();
      for (const m of muts) {
        if (m.type === 'characterData') translateNode(m.target);
        else if (m.type === 'attributes') translateNode(m.target);
        else for (const n of m.addedNodes) translateNode(n);
      }
      observe();
    });
    observe();
  }
}

function observe() {
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

export function savedLang() {
  try {
    return localStorage.getItem(KEY) || 'tr';
  } catch {
    return 'tr';
  }
}
