// Turns a comment into an answer 1-4, or 0 when it is ordinary chat.
const latin = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0);
export const plain = s => latin(String(s)).toLowerCase()
  .replace(/[\u200b-\u200f\u064b-\u0652\u0640\ufe0f\u20e3]/g, '')
  .replace(/ك/g, 'ک').replace(/[يى]/g, 'ی').replace(/[ةھ]/g, 'ه').replace(/ه(?=\s|$)/g, 'ە')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function parseAnswer(text, options) {
  const t = plain(text);
  if (!t || t.length > 60) return 0;
  if (/^([1-4])(\s*\1)*$/.test(t)) return +t[0];           // 4, ٤, 4️⃣, "4 4 4", 444
  const same = options.findIndex(o => plain(o) === t);      // the answer written out
  if (same >= 0) return same + 1;
  const n = t.match(/\d+/g);                                // "وەڵام 3"
  return n?.length === 1 && /^[1-4]$/.test(n[0]) && t.length <= 14 ? +n[0] : 0;
}
