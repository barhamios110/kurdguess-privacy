// The question format and its checks, shared by the dashboard, the game server and the tests.
import { plain } from './answer.js';

export const LIMITS = { question: 90, option: 28, topic: 20 };
export const sameKey = q => plain(q);

/** Checks one question. Returns { ok: question } or { error: why }. */
export function checkQuestion(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return { error: 'This is not a question.' };
  const text = v => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim() : '');
  const q = text(x.q ?? x.question), topic = text(x.topic) || 'گشتی', list = x.options ?? x.answers;
  if (!q) return { error: 'The question text is missing.' };
  if (q.length > LIMITS.question) return { error: `The question is too long (${q.length} letters, most is ${LIMITS.question}).` };
  if (topic.length > LIMITS.topic) return { error: `The topic is too long (most is ${LIMITS.topic} letters).` };
  if (!Array.isArray(list) || list.length !== 4) return { error: 'It needs exactly 4 answers.' };
  const options = list.map(text);
  if (options.some(o => !o)) return { error: 'One of the answers is empty.' };
  const long = options.find(o => o.length > LIMITS.option);
  if (long) return { error: `An answer is too long (most is ${LIMITS.option} letters): ${long}` };
  if (new Set(options.map(o => o.toLowerCase())).size < 4) return { error: 'Two answers are the same.' };
  const answer = Number(x.answer);
  if (![1, 2, 3, 4].includes(answer)) return { error: 'The right answer must be a number from 1 to 4.' };
  return { ok: { topic, q, options, answer } };
}

/** Sorts an uploaded list into new questions, ones already there, and ones with a problem. */
export function sortUpload(data, existing = []) {
  const list = Array.isArray(data) ? data : data?.questions;
  if (!Array.isArray(list)) throw new Error('This file has no list of questions in it.');
  const seen = new Set(existing.map(x => sameKey(x.q))), out = { fresh: [], repeated: [], bad: [] };
  list.forEach((x, i) => {
    const { ok, error } = checkQuestion(x);
    if (error) return out.bad.push({ number: i + 1, q: String(x?.q ?? x?.question ?? '').slice(0, 90), error });
    const key = sameKey(ok.q);
    if (seen.has(key)) return out.repeated.push(ok);
    seen.add(key); out.fresh.push(ok);
  });
  return out;
}

/** Reads JSON text, also when it was pasted with ``` around it. */
export function readJson(text) {
  const t = text.replace(/^\uFEFF/, '').replace(/^\s*```\w*\s*|\s*```\s*$/g, '').trim();
  if (!t) throw new Error('It is empty.');
  try { return JSON.parse(t); } catch { throw new Error('This is not a complete JSON file. Ask Claude to make it again.'); }
}
export const toJson = list => '[\n' + list.map(q => JSON.stringify(q)).join(',\n') + '\n]\n';

/** Where questions are kept: a file next to the game server, or this browser when there is no server. */
export const hasServer = () => ['localhost', '127.0.0.1'].includes(location.hostname);
const KEY = 'kgl.questions';
export async function loadQuestions() {
  if (!hasServer()) try { const own = JSON.parse(localStorage.getItem(KEY)); if (own?.length) return own; } catch {}
  return (await fetch('questions.json', { cache: 'no-store' })).json();
}
export async function saveQuestions(list) {
  if (!hasServer()) return localStorage.setItem(KEY, JSON.stringify(list));
  const r = await fetch('/questions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(list) });
  if (!r.ok) throw new Error(await r.text() || 'Saving failed.');
}
export function onQuestionsChanged(run) { addEventListener('storage', e => { if (e.key === KEY) run(); }); }
