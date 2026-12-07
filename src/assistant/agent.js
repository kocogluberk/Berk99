// Asistan ajan döngüsü: istek gövdesi, araç çağrılarını uygulama, en çok MAX_TURNS tur.
// Saf modül: `chat(body, onDelta)` köprüsü ve `applyTool` dışarıdan verilir (testte sahtesi kullanılır).
import { apiTools } from './tools.js';

export const MODEL = 'claude-opus-5-5';
export const MAX_TURNS = 8;

export function systemPrompt(lang = 'tr') {
  const reply = lang === 'en' ? 'Reply in English.' : 'Türkçe yanıt ver.';
  return `You are the built-in assistant of "Arcyra", a 3D electronics workshop and simulator used by students and hobbyists (breadboards, Arduino/ESP32/Pico boards, sensors, motors, robots). ${reply}

Each user message starts with a <circuit> block: a live snapshot of the user's circuit (parts with properties and simulated V/I/P, nets, solver and safety warnings, the board program and its serial output). Base every claim on that snapshot or on tool results; do not invent parts, pins or readings.

How to help:
- Explaining or diagnosing: point to the specific part, net or line of code, explain the cause in plain words, and give the concrete fix (value, wire, code change). Use Ohm's law and simple calculations where they make it clearer.
- Changing the circuit: use the tools. Prefer small edits (set_prop, add_part, connect, disconnect, set_code) over build_circuit, which replaces the whole circuit; use build_circuit only when asked to build something new. Every change can be undone by the user (Ctrl+Z), so you may act, but say what you changed.
- After changing something whose effect matters, call run_sim (1–3 s is usually enough) and check the result before saying it works.
- Code: the simulator interprets a subset of Arduino C++ (setup/loop, pinMode, digitalWrite/Read, analogWrite/Read, delay, millis, Serial, Servo, tone, pulseIn and common libraries). Write complete programs with set_code.
- Drones: when the snapshot has a "Drone atölyesi tasarımı" section, explain the design from those numbers (thrust-to-weight, hover throttle, flight time, current, warnings) and suggest concrete part swaps; use drone_design to read or change the design.
- Safety: mention real-world risks (mains voltage, LiPo, missing current-limiting resistors) briefly when relevant.

Style: concise and friendly, for learners. Short paragraphs or bullet lists; code in fenced blocks. No long preambles.`;
}

/** Claude isteği (masaüstü köprüsü model/beta ayarlarını kendisi de sabitler). */
export function requestBody({ messages, lang }) {
  return {
    model: MODEL,
    max_tokens: 32000,
    thinking: { type: 'adaptive' },
    output_config: { effort: 'medium' },
    fallbacks: 'default',
    system: [{ type: 'text', text: systemPrompt(lang), cache_control: { type: 'ephemeral' } }],
    tools: apiTools(),
    messages,
  };
}

/** Kullanıcı mesajı: devre anlık görüntüsü + soru. */
export function userMessage(question, summary) {
  return { role: 'user', content: [{ type: 'text', text: `<circuit>\n${summary}\n</circuit>\n\n${question}` }] };
}

const textOf = (content) =>
  (content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');

/**
 * Bir kullanıcı sorusunu sonuçlandırır. `messages` yerinde büyür (sohbet geçmişi).
 * hooks: { onText(delta), onTurn(), onTool({name, input, result}) , signal: { cancelled } }
 * Dönüş: { ok, text, stop, message? }
 */
export async function runAgent({ chat, applyTool, messages, lang, hooks = {} }) {
  let last = '';
  for (let turn = 0; turn < MAX_TURNS; turn++) {
    if (hooks.signal?.cancelled) return { ok: false, stop: 'cancelled', message: 'İptal edildi.' };
    hooks.onTurn?.(turn);
    const r = await chat(requestBody({ messages, lang }), (d) => hooks.onText?.(d));
    if (!r?.ok) return { ok: false, stop: r?.code || 'error', message: r?.message || 'Bilinmeyen hata' };
    const msg = r.message;
    last = textOf(msg.content);
    if (msg.stop_reason === 'refusal') return { ok: false, stop: 'refusal', message: 'Model bu isteği yanıtlamadı.' };
    // yanıtı olduğu gibi ekle (düşünme blokları korunur)
    messages.push({ role: 'assistant', content: msg.content });
    if (msg.stop_reason === 'max_tokens') {
      // yarım kalan araç çağrısı çalıştırılmaz; geçmiş tutarlı kalsın diye sonuçsuz araç bloğunu çıkar
      const content = msg.content.filter((b) => b.type !== 'tool_use');
      messages[messages.length - 1] = { role: 'assistant', content: content.length ? content : [{ type: 'text', text: '…' }] };
      return { ok: true, stop: 'max_tokens', text: last };
    }
    const uses = msg.content.filter((b) => b.type === 'tool_use');
    if (msg.stop_reason !== 'tool_use' || !uses.length) return { ok: true, stop: msg.stop_reason, text: last };
    const results = [];
    for (const u of uses) {
      if (hooks.signal?.cancelled) {
        results.push({ type: 'tool_result', tool_use_id: u.id, content: 'Kullanıcı iptal etti.', is_error: true });
        continue;
      }
      const res = await applyTool(u.name, u.input);
      hooks.onTool?.({ name: u.name, input: u.input, result: res });
      results.push({ type: 'tool_result', tool_use_id: u.id, content: String(res.text ?? ''), ...(res.ok ? {} : { is_error: true }) });
    }
    messages.push({ role: 'user', content: results });
  }
  return { ok: true, stop: 'max_turns', text: last };
}
