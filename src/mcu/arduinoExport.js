// Simülatördeki Arduino kodunu gerçek karta yüklenecek .ino çizimine (sketch) hazırlar:
// gerekli #include satırlarını ekler, kurulacak kütüphaneleri ve kart FQBN'ini belirler,
// simülatörde çalışıp gerçek kartta çalışmayacak yapıları uyarır. Saf fonksiyonlar (test edilir).

/** Kart türü → arduino-cli FQBN ve çekirdek paketi */
export const BOARD_FQBN = {
  uno: { fqbn: 'arduino:avr:uno', core: 'arduino:avr', name: 'Arduino Uno' },
  nano: { fqbn: 'arduino:avr:nano', core: 'arduino:avr', name: 'Arduino Nano', cpuOptions: [['atmega328', 'ATmega328P (yeni bootloader)'], ['atmega328old', 'ATmega328P (eski bootloader — çoğu klon)']] },
};

/** Simülatörün tanıdığı kütüphane sınıfları → gerçek başlık dosyaları ve Kütüphane Yöneticisi adları */
export const LIBS = [
  { use: /\bServo\b/, headers: ['Servo.h'], libs: ['Servo'] },
  { use: /\bLiquidCrystal_I2C\b/, headers: ['Wire.h', 'LiquidCrystal_I2C.h'], libs: ['LiquidCrystal I2C'] },
  { use: /\bDHT\b/, headers: ['DHT.h'], libs: ['DHT sensor library', 'Adafruit Unified Sensor'] },
  { use: /\bAdafruit_NeoPixel\b/, headers: ['Adafruit_NeoPixel.h'], libs: ['Adafruit NeoPixel'] },
  { use: /\bStepper\b/, headers: ['Stepper.h'], libs: ['Stepper'] },
  { use: /\bSoftwareSerial\b/, headers: ['SoftwareSerial.h'], libs: [] },
  { use: /\bAdafruit_SSD1306\b/, headers: ['Wire.h', 'Adafruit_GFX.h', 'Adafruit_SSD1306.h'], libs: ['Adafruit SSD1306', 'Adafruit GFX Library'] },
  { use: /\bKeypad\b|\bmakeKeymap\b/, headers: ['Keypad.h'], libs: ['Keypad'] },
  { use: /\bTM1637Display\b/, headers: ['TM1637Display.h'], libs: ['TM1637'] },
  { use: /\bLedControl\b/, headers: ['LedControl.h'], libs: ['LedControl'] },
  { use: /\bMPU6050\b/, headers: ['Wire.h', 'MPU6050_light.h'], libs: ['MPU6050_light'] },
  { use: /\bIrReceiver\b|\bIRrecv\b/, headers: ['IRremote.hpp'], libs: ['IRremote'] },
  { use: /\bMFRC522\b/, headers: ['SPI.h', 'MFRC522.h'], libs: ['MFRC522'] },
  { use: /\bRF24\b/, headers: ['SPI.h', 'nRF24L01.h', 'RF24.h'], libs: ['RF24'] },
  { use: /\bRTC_DS3231\b|\bRTC_DS1307\b|\bDateTime\b/, headers: ['RTClib.h'], libs: ['RTClib'] },
  { use: /\bSD\s*\.|\bFile\b/, headers: ['SPI.h', 'SD.h'], libs: ['SD'] },
  { use: /\bAdafruit_BMP280\b/, headers: ['Adafruit_BMP280.h'], libs: ['Adafruit BMP280 Library'] },
  { use: /\bBH1750\b/, headers: ['Wire.h', 'BH1750.h'], libs: ['BH1750'] },
  { use: /\bQMC5883LCompass\b/, headers: ['Wire.h', 'QMC5883LCompass.h'], libs: ['QMC5883LCompass'] },
  { use: /\bHX711\b/, headers: ['HX711.h'], libs: ['HX711 Arduino Library'] },
  { use: /\bAdafruit_TCS34725\b/, headers: ['Wire.h', 'Adafruit_TCS34725.h'], libs: ['Adafruit TCS34725'] },
  { use: /\bTinyGPSPlus\b/, headers: ['TinyGPSPlus.h'], libs: ['TinyGPSPlus'] },
  { use: /\bWiFi\s*\.|\bWiFiClient\b/, headers: ['WiFi.h'], libs: [] },
  { use: /\bWebServer\b/, headers: ['WiFi.h', 'WebServer.h'], libs: [] },
  { use: /\bPubSubClient\b/, headers: ['WiFi.h', 'PubSubClient.h'], libs: ['PubSubClient'] },
  { use: /\bDallasTemperature\b|\bOneWire\b/, headers: ['OneWire.h', 'DallasTemperature.h'], libs: ['OneWire', 'DallasTemperature'] },
  { use: /\bMAX6675\b/, headers: ['max6675.h'], libs: ['MAX6675 library'] },
  { use: /\bAdafruit_INA219\b/, headers: ['Wire.h', 'Adafruit_INA219.h'], libs: ['Adafruit INA219'] },
  { use: /\bAdafruit_ADS1115\b/, headers: ['Adafruit_ADS1X15.h'], libs: ['Adafruit ADS1X15'] },
  { use: /\bAdafruit_MCP4725\b/, headers: ['Adafruit_MCP4725.h'], libs: ['Adafruit MCP4725'] },
  { use: /\bVL53L0X\b/, headers: ['Wire.h', 'VL53L0X.h'], libs: ['VL53L0X'] },
  { use: /\bAdafruit_MLX90614\b/, headers: ['Adafruit_MLX90614.h'], libs: ['Adafruit MLX90614 Library'] },
  { use: /\bAdafruit_BME280\b/, headers: ['Adafruit_BME280.h'], libs: ['Adafruit BME280 Library'] },
  { use: /\bAdafruit_SHT31\b/, headers: ['Adafruit_SHT31.h'], libs: ['Adafruit SHT31 Library'] },
  { use: /\bAdafruit_AHTX0\b/, headers: ['Adafruit_AHTX0.h'], libs: ['Adafruit AHTX0'] },
  { use: /\bAHT20\b/, headers: ['SparkFun_Qwiic_Humidity_AHT20.h'], libs: ['SparkFun Qwiic Humidity AHT20'] },
  { use: /\bAdafruit_BMP085\b/, headers: ['Adafruit_BMP085.h'], libs: ['Adafruit BMP085 Library'] },
  { use: /\bMAX30105\b/, headers: ['MAX30105.h'], libs: ['SparkFun MAX3010x Pulse and Proximity Sensor Library'] },
  { use: /\bMPU9250\b/, headers: ['MPU9250.h'], libs: ['MPU9250'] },
  { use: /\bAS5600\b/, headers: ['AS5600.h'], libs: ['AS5600'] },
  { use: /\bAdafruit_APDS9960\b/, headers: ['Adafruit_APDS9960.h'], libs: ['Adafruit APDS9960 Library'] },
  { use: /\bAdafruit_CCS811\b/, headers: ['Adafruit_CCS811.h'], libs: ['Adafruit CCS811 Library'] },
  { use: /\bNewPing\b/, headers: ['NewPing.h'], libs: ['NewPing'] },
  { use: /\bAdafruit_ST7735\b/, headers: ['SPI.h', 'Adafruit_GFX.h', 'Adafruit_ST7735.h'], libs: ['Adafruit ST7735 and ST7789 Library', 'Adafruit GFX Library'] },
  { use: /\bAdafruit_ILI9341\b/, headers: ['SPI.h', 'Adafruit_GFX.h', 'Adafruit_ILI9341.h'], libs: ['Adafruit ILI9341', 'Adafruit GFX Library'] },
  { use: /\bAdafruit_PCD8544\b/, headers: ['SPI.h', 'Adafruit_GFX.h', 'Adafruit_PCD8544.h'], libs: ['Adafruit PCD8544 Nokia 5110 LCD library', 'Adafruit GFX Library'] },
  { use: /\bAdafruit_SH1106G\b/, headers: ['Wire.h', 'Adafruit_GFX.h', 'Adafruit_SH110X.h'], libs: ['Adafruit SH110X', 'Adafruit GFX Library'] },
  { use: /\bAccelStepper\b/, headers: ['AccelStepper.h'], libs: ['AccelStepper'] },
  { use: /\bDFRobotDFPlayerMini\b/, headers: ['DFRobotDFPlayerMini.h'], libs: ['DFRobotDFPlayerMini'] },
  { use: /\bPCF8574\b/, headers: ['Wire.h', 'PCF8574.h'], libs: ['PCF8574'] },
  { use: /\bLoRa\b/, headers: ['SPI.h', 'LoRa.h'], libs: ['LoRa'] },
  { use: /\bMCP_CAN\b/, headers: ['SPI.h', 'mcp_can.h'], libs: ['mcp_can'] },
  { use: /\bTCA9548A\b/, headers: ['Wire.h', 'TCA9548A.h'], libs: ['TCA9548A'] },
  { use: /\bTCA9548\b/, headers: ['Wire.h', 'TCA9548.h'], libs: ['TCA9548'] },
  { use: /\bWire\s*\./, headers: ['Wire.h'], libs: [] },
];

/** Yorum ve metinleri boşlukla değiştir (anahtar sözcük ararken yanlış eşleşmesin) */
function stripCommentsAndStrings(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, ' ')
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/'(?:\\.|[^'\\\n])'/g, "''");
}

/**
 * @param code simülatördeki program
 * @param board 'uno' | 'nano'
 * @returns { ino, libs, fqbn, core, warnings, errors }
 */
export function prepareSketch(code, board = 'uno', { cpu } = {}) {
  const warnings = [];
  const errors = [];
  const info = BOARD_FQBN[board];
  if (!info) {
    errors.push(board === 'esp32' ? 'ESP32 için gerçek karta yükleme henüz desteklenmiyor (yalnızca Arduino Uno ve Nano).' : 'Bu kart (Raspberry Pi / Pico) Python ile programlanır; gerçek karta yükleme yalnızca Arduino Uno ve Nano için var.');
    return { ino: code, libs: [], fqbn: null, core: null, warnings, errors };
  }
  const src = String(code ?? '');
  const bare = stripCommentsAndStrings(src);
  if (!/\bvoid\s+setup\s*\(/.test(bare)) errors.push('`void setup()` fonksiyonu yok.');
  if (!/\bvoid\s+loop\s*\(/.test(bare)) errors.push('`void loop()` fonksiyonu yok.');

  const have = new Set([...src.matchAll(/^\s*#\s*include\s*[<"]([^>"]+)[>"]/gm)].map((m) => m[1].trim()));
  const headers = [];
  const libs = [];
  for (const L of LIBS) {
    if (!L.use.test(bare)) continue;
    for (const h of L.headers) if (!have.has(h) && !headers.includes(h)) headers.push(h);
    for (const l of L.libs) if (!libs.includes(l)) libs.push(l);
  }
  // simülatöre özgü ya da AVR'de olmayan yapılar
  if (/\bSerial\s*\.\s*printf\s*\(/.test(bare)) warnings.push('`Serial.printf` Arduino Uno/Nano’da yok: `sprintf` ile bir metne yazıp `Serial.print` kullan.');
  if (/\bfloat\b[^;]*%f|sprintf\s*\([^;]*%[0-9.]*f/.test(src)) warnings.push('AVR’de `sprintf` ondalık sayı (%f) yazmaz; `dtostrf` kullan.');
  if (/\bString\b/.test(bare) && (src.match(/\bString\b/g) || []).length > 20) warnings.push('Çok sayıda `String` kullanımı Uno’nun 2 KB belleğini zorlayabilir.');
  if (/\bdelay\s*\(\s*0\s*\)/.test(bare)) warnings.push('`delay(0)` gerçek kartta beklemez.');

  const head = headers.length ? `// Arcyra: gerçek kart için eklenen kütüphaneler\n${headers.map((h) => `#include <${h}>`).join('\n')}\n\n` : '';
  const fqbn = board === 'nano' && cpu ? `${info.fqbn}:cpu=${cpu}` : info.fqbn;
  return { ino: head + src.replace(/\r\n?/g, '\n'), libs, fqbn, core: info.core, warnings, errors };
}

/** Kart adına göre güvenli dosya/klasör adı */
export function sketchName(label) {
  const s = String(label || 'devre3b')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ıİ]/g, 'i')
    .replace(/[^A-Za-z0-9_]/g, '_')
    .replace(/^([^A-Za-z])/, 'd_$1')
    .slice(0, 40);
  return s || 'devre3b';
}
