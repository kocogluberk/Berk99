// Tarayıcısız testler için en küçük tuval (canvas) taklidi: modeller doku çizerken çökmeden kurulsun.
// Çizim çağrıları boşa gider; yalnız ölçüm / gradyan / piksel okuma gibi değer döndüren çağrılar karşılanır.
// Kullanım: import './helpers/canvas-stub.js' (model modüllerinden ÖNCE).
const noop = () => {};
const grad = { addColorStop: noop };

function context(canvas) {
  const own = { canvas };
  return new Proxy(own, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: String(s).length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient' || k === 'createPattern') return () => grad;
      if (k === 'getImageData' || k === 'createImageData') return (...a) => {
        const [w, h] = a.length >= 4 ? [a[2], a[3]] : [a[0], a[1]];
        return { data: new Uint8ClampedArray(Math.max(1, (w | 0) * (h | 0) * 4)), width: w | 0, height: h | 0 };
      };
      if (k === 'getLineDash') return () => [];
      if (k === 'isPointInPath' || k === 'isPointInStroke') return () => false;
      return noop;
    },
    set(t, k, v) {
      t[k] = v;
      return true;
    },
  });
}

function element(tag) {
  const el = {
    tagName: String(tag).toUpperCase(),
    width: 300,
    height: 150,
    style: {},
    dataset: {},
    children: [],
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop,
    removeEventListener: noop,
    setAttribute: noop,
    appendChild: noop,
    toDataURL: () => 'data:,',
    getContext(kind) {
      if (kind !== '2d') return null;
      return (el._ctx ||= context(el));
    },
  };
  return el;
}

if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    createElement: element,
    createElementNS: (_ns, tag) => element(tag),
  };
}
globalThis.window ??= globalThis;
globalThis.devicePixelRatio ??= 1;
