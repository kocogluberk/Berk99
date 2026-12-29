// Türkçe sayı ekleri: yüzdeler "%86’sı", "%3’ü", "%64’ünde" diye okunduğu gibi yazılsın.
const BIR = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u']; // bir…dokuz
const ON = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı']; // on…doksan

/** İyelik eki: 86 → "sı", 3 → "ü", 100 → "ü", 0 → "ı" */
export function iyelik(n) {
  const v = Math.abs(Math.round(n)) % 100;
  if (v % 10) return BIR[v % 10];
  if (v) return ON[v / 10];
  return n ? 'ü' : 'ı'; // yüz / sıfır
}
/** "%86’sı" */
export const yuzde = (n) => `%${Math.round(n)}’${iyelik(n)}`;
/** "%64’ünde" */
export const yuzdede = (n) => {
  const e = iyelik(n);
  return `%${Math.round(n)}’${e}n${/[iü]$/.test(e) ? 'de' : 'da'}`;
};
