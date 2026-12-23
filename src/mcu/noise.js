// Boştaki analog pinin gürültüsü. randomSeed(analogRead(A0)) gerçek kartta her açılışta farklı bir tohum verir;
// uygulama bunu açar (main.js), testler ve ölçümler kapalı tutar ki sonuçlar yinelenebilsin.
export const pinNoise = { on: false };
