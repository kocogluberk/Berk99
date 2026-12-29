// Kod rehberleri: görev pistlerinin robot projeleri (biçim: src/ui/guide-view.js, ölçüm: scripts/guide-lab.mjs)
export default {
  'Duvar izleyen robot: PD ile 20 cm': {
    nasil: [
      { p: 'Karanlık bir koridorda elini duvara değdirerek yürüdüğünü düşün. Elin duvardan ayrılırsa duvara yaklaşırsın, dirseğin bükülürse uzaklaşırsın. Bu robotun “eli” sağ yandaki ultrasonik sensördür: duvarı hep **20 cm** uzakta tutmaya çalışır.' },
      { p: 'Robotun üç durumu vardır ve döngünün her turunda yalnız biri çalışır:' },
      { table: { head: ['Ne görüyor?', 'Ne demek?', 'Ne yapıyor?'], rows: [
        ['Ön sensör 26 cm’den yakın', 'Önümde duvar var (iç köşe)', 'Olduğu yerde sola döner'],
        ['Sağ sensör 45 cm’den uzak', 'Duvar bitti (dış köşe)', 'Sağa geniş bir kavis çizer'],
        ['İkisi de değil', 'Yanımda düz duvar var', 'PD ile 20 cm’yi korur'],
      ] } },
      { h: 'Neden yalnız P yetmiyor?' },
      { p: '**P** (oransal) terim “duvardan ne kadar uzaktayım?” sorusuna bakar. Robot duvara dönükken 20 cm’ye tam vardığında hata sıfırdır, P susar; ama robotun burnu hâlâ duvara bakıyordur ve robot duvara çarpana kadar yaklaşır. **D** (türev) terim “uzaklık ne hızla değişiyor?” sorusuna bakar ve robot duvara hızla yaklaşırken daha varmadan direksiyonu geri çevirir.' },
      { formula: 'düzeltme = KP · hata + KD · (hata − önceki hata)', where: ['hata: ölçülen uzaklık − 20 (cm)', 'KP: uzaklığa tepki', 'KD: uzaklığın değişme hızına tepki'] },
      { box: 'tip', title: 'Dış köşe neden kavisle dönülür?', text: 'Duvar bittiği anda sağ sensör boşluğu görür ve hata birden çok büyür. PD bu dev hatayla robotu yerinde sağa çevirir, robot köşeye takılırdı. Kod bu yüzden 45 cm’den sonrasını “duvar yok” sayar ve sabit bir kavise geçer: sol teker hızlı, sağ teker yavaş.' },
    ],
    akis: [
      ['bas', 'Başla: pinleri kur'],
      ['is', 'Ön ve sağ uzaklığı ölç'],
      ['eger', 'Ön < 26 cm mi?', 'Olduğun yerde sola dön'],
      ['eger', 'Sağ > 45 cm mi?', 'Sağa geniş kavis çiz'],
      ['is', 'hata = sağ − 20; PD düzeltmesini hesapla'],
      ['is', 'Sol tekere ekle, sağ tekerden çıkar'],
      ['don', '15 ms bekle, başa dön'],
    ],
    kod: [
      { at: 'long mesafe(int trig, int echo)', n: 6, t: 'Uzaklık ölçme', d: 'TRIG ucuna 10 µs’lik bir darbe verilir; sensör 8 ses darbesi yollar ve ECHO ucunu yankı dönene kadar HIGH tutar. Ses 1 cm’yi gidip gelmek için yaklaşık 58 µs harcar; süreyi 58’e bölmek doğrudan santimetre verir.' },
      { at: 'const float HEDEF = 20;', n: 4, t: 'Ayarlar en üstte', d: 'Robotun davranışını bu dört sayı belirler. Sayıların kodun içine dağılması yerine başta adlarıyla durması, deneme yaparken tek satır değiştirmeni sağlar.' },
      { at: 'if (on < 26)', n: 3, t: 'İç köşe', d: 'Tekerler ters yönde döner, robot olduğu yerde sola döner. `onceki = 0` satırı önemlidir: dönüşten önceki hata artık anlamsızdır, saklansaydı dönüşten sonraki ilk türev çok büyük çıkar ve robot savrulurdu.' },
      { at: 'else if (sag > 45)', n: 3, t: 'Dış köşe', d: 'Sol teker 165, sağ teker 72: robot sağa doğru geniş bir yay çizer ve köşenin öbür yüzündeki duvarı yeniden bulur.' },
      { at: 'float hata = sag - HEDEF;', n: 3, t: 'Hata ve türevi', d: 'Hata artıysa robot duvardan uzaktır. Türev, iki ölçüm arasındaki farktır; robot duvara yaklaşıyorsa eksi çıkar.' },
      { at: 'int duz = constrain(', n: 2, t: 'Düzeltmeyi tekerlere paylaştır', d: '`constrain` düzeltmeyi ±55 ile sınırlar; sınır olmasaydı büyük bir hatada sağ tekerin hızı eksiye düşebilir ve robot kendi çevresinde dönerdi. Düzeltme sola eklenip sağdan çıkarıldığı için robotun ortalama hızı hep 140 kalır.' },
    ],
    dene: [
      { t: 'D’yi kapat', find: 'KD = 90', to: 'KD = 0', d: 'Robot duvara dalgalı yaklaşır. Köşeden sonra duvarı yakaladığında zamanında doğrulamaz.', olc: '2 çarpma, bir tur 17,9 s. İlk kodla çarpma yok, tur 15,6 s.' },
      { t: 'KP’yi düşür', find: 'KP = 5', to: 'KP = 1.5', d: 'Tepki yumuşar. D’nin payı görece büyüdüğü için robot daha az salınır ama 20 cm’ye daha yavaş oturur.', olc: 'Çarpma yok, tur 14,6 s; son düzlükte uzaklık 20 yerine 27–29 cm.' },
      { t: 'Daha hızlı git', find: 'const int HIZ = 140;', to: 'const int HIZ = 190;', d: 'Aynı ayarlar daha yüksek hızda yetmez: robot iki ölçüm arasında daha çok yol alır, düzeltme geç kalır.', olc: 'Tur 13,9 s’ye iner ama robot 1 kez çarpar.' },
      { t: 'Duvara daha yakın dur', find: 'const float HEDEF = 20;', to: 'const float HEDEF = 12;', d: 'Hata payı daralır. Robotun yarıçapı 9 cm olduğundan 12 cm’de köşede dönecek yer kalmaz.', olc: '1 çarpma, tur 15,2 s.' },
    ],
    ileri: [
      'Sensörü sağ yerine sola tak ve aynı adayı ters yönde dolaşan kodu yaz: hangi işaretler değişir?',
      'Uzaklık 20 cm’ye yakınken hızı artıran, hata büyüyünce yavaşlatan bir satır ekle. Tur süresi çarpma olmadan ne kadar kısalıyor?',
      'Dış köşedeki 165 ve 72 değerlerini değiştir. Yayın yarıçapı küçülünce robot köşeye ne kadar yaklaşıyor?',
    ],
  },
};
