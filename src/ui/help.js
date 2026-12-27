// "Nasıl kullanılır?" penceresi: masaüstünde fare ve klavye, telefonda parmak hareketleri (çevirileri tests/i18n-ui.test.js denetler)
const HELP = [
  {
    title: 'Tezgâh',
    rows: [
      ['Kamerayı döndür', ['Boş alanda sürükle']],
      ['Kaydır', ['Sağ tıkla sürükle']],
      ['Yakınlaştır', ['Tekerlek']],
      ['Parçayı taşı', ['Parçayı sürükle'], 'Breadboard üstüne bırakınca bacaklar deliklere takılır.'],
      ['Kablo bağla', ['2', 'iki uca tıkla'], 'Aradaki boşluğa tıklarsan köşe eklenir.'],
      ['Kabloyu bük', ['Kabloya çift tıkla'], 'Sonra sarı tutamağı sürükle.'],
      ['Anahtarı aç / kapat', ['İki kez tıkla'], 'Butonlara basılı tutulur.'],
    ],
  },
  {
    title: 'Seçim ve düzenleme',
    rows: [
      ['Seçime ekle / çıkar', ['Shift', 'tık']],
      ['Kutuyla seç', ['Shift', 'boş alanda sürükle']],
      ['Tümünü seç', ['Ctrl', 'A']],
      ['Döndür', ['R']],
      ['Sil', ['Del']],
      ['Geri al / yinele', ['Ctrl', 'Z'], '', ['Ctrl', 'Y']],
      ['Kopyala / yapıştır', ['Ctrl', 'C'], '', ['Ctrl', 'V']],
      ['Çoğalt', ['Ctrl', 'D']],
    ],
  },
  {
    title: 'Görünüm ve simülasyon',
    rows: [
      ['Her şeyi ara', ['Ctrl', 'K'], 'Parça, proje, ders, hesaplayıcı ve komutlar.'],
      ['Duraklat / sürdür', ['Boşluk']],
      ['3B / şema', ['Tab']],
      ['Görünümü sığdır', ['F']],
      ['Etiketleri gizle', ['L']],
      ['Seç, kablo, ölç, alan, havya', ['1', '–', '5']],
      ['Vazgeç', ['Esc']],
      ['Bu pencere', ['?']],
    ],
  },
  {
    title: 'Kod ve ölçüm',
    rows: [
      ['Kod yaz', ['Kartı seç', '*Düzenle'], 'Arduino C, Raspberry Pi ve Pico için Python.'],
      ['Kesme noktası', ['Satır numarasına tıkla']],
      ['Adım / devam', ['F10'], '', ['F8']],
      ['Osiloskop, multimetre, jeneratör', ['Parçalar › Ölçü']],
    ],
  },
];

// Telefon ve tablet: klavye yerine parmak hareketleri
const TOUCH = [
  {
    title: 'Tezgâh',
    rows: [
      ['Kamerayı döndür', ['Boş alanda sürükle']],
      ['Yakınlaştır ve kaydır', ['İki parmak']],
      ['Parçayı taşı', ['Parçayı sürükle'], 'Breadboard üstüne bırakınca bacaklar deliklere takılır.'],
      ['Kablo bağla', ['*Kablo', 'iki uca dokun'], 'Aradaki boşluğa dokunursan köşe eklenir.'],
      ['Anahtarı aç / kapat', ['İki kez dokun'], 'Butonlara basılı tutulur.'],
      ['Parça menüsü', ['Yarım saniye basılı tut'], 'Döndür, çoğalt, bilgi kartı, sil.'],
    ],
  },
  {
    title: 'Seçim ve düzenleme',
    rows: [
      ['Kutuyla seç', ['*Alan', 'sürükle'], 'Parçalara dokunarak seçime ekle ya da çıkar.'],
      ['Döndür, sil, geri al', ['Araç düğmeleri']],
      ['Ölç', ['*Ölç', 'uca dokun'], 'O noktadaki gerilimi gösterir.'],
      ['Kod yaz', ['Kartı seç', '*Düzenle'], 'Arduino C, Raspberry Pi ve Pico için Python.'],
      ['Paneli kapat', ['Android geri tuşu']],
    ],
  },
];

const KEY = /^(Ctrl|Shift|Esc|Tab|Del|Boşluk|F\d+|.)$/;
const keys = (list, t) =>
  list.map((k) => (k === '–' ? '<i>–</i>' : k[0] === '*' ? `<b>${t(k.slice(1))}</b>` : KEY.test(k) ? `<kbd>${t(k)}</kbd>` : `<span>${t(k)}</span>`)).join('');

export function helpHTML(t = (s) => s, touch = false) {
  return (touch ? TOUCH : HELP).map(
    (g) => `<section><h3>${t(g.title)}</h3><dl>${g.rows
      .map(([what, how, note, alt]) => `<div><dt>${t(what)}${note ? `<small>${t(note)}</small>` : ''}</dt><dd>${keys(how, t)}${alt ? `<i>/</i>${keys(alt, t)}` : ''}</dd></div>`)
      .join('')}</dl></section>`,
  ).join('');
}

/** Penceredeki çevrilecek bütün metinler (çeviri testi için) */
export const helpTexts = () =>
  [...HELP, ...TOUCH].flatMap((g) => [g.title, ...g.rows.flatMap(([w, h, n, a]) => [w, n, ...[...h, ...(a || [])].map((k) => k.replace('*', '')).filter((k) => !/^(Ctrl|Shift|Esc|Tab|Del|F\d+|.)$/.test(k))])]).filter(Boolean);
