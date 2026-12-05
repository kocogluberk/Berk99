// Yönlendirmeyi arayüzü kilitlemeden arka planda çalıştırır.
import { autoRoute } from './route.js';

self.onmessage = (e) => {
  try {
    self.postMessage(autoRoute(e.data));
  } catch (err) {
    self.postMessage({ error: String(err?.message || err) });
  }
};
