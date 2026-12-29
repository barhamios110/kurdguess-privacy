import { sortUpload, checkQuestion, readJson, toJson, loadQuestions, saveQuestions, hasServer, sameKey, LIMITS } from './questions.js';
import { plain } from './answer.js';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const count = n => `${n} question${n === 1 ? '' : 's'}`;
let list = [], before = null, upload = null, editing = -1, shown = 60, busy = false, barTimer;

async function change(next, message) {
  if (busy) return false;
  busy = true;
  try { await saveQuestions(next); } catch (e) { say(`Not saved. ${e.message === 'Failed to fetch' ? 'The game server is not running.' : e.message}`, false); return false; } finally { busy = false; }
  before = list; list = next; draw(); say(message, true); return true;
}
function say(text, undo) {
  $('barText').textContent = text; $('undo').hidden = !undo; $('bar').hidden = false;
  clearTimeout(barTimer); barTimer = setTimeout(() => { $('bar').hidden = true; }, 12000);
}
$('undo').onclick = async () => { if (before && await change(before, 'Undone.')) $('undo').hidden = true; };

function draw() {
  $('total').textContent = `${count(list.length)} in the game`;
  const topics = [...new Set(list.map(q => q.topic))], now = topics.includes($('topic').value) ? $('topic').value : '';
  const all = el('option', 'هەموو'); all.value = '';
  $('topic').replaceChildren(all, ...topics.map(t => { const o = el('option', `${t} (${list.filter(q => q.topic === t).length})`); o.value = t; return o; })); $('topic').value = now;
  $('topics').replaceChildren(...topics.map(t => { const o = el('option'); o.value = t; return o; }));
  const find = plain($('find').value), hits = list.map((q, i) => [q, i]).filter(([q]) => (!now || q.topic === now) && (!find || plain([q.q, ...q.options].join(' ')).includes(find))).reverse();
  $('list').replaceChildren(...hits.slice(0, shown).map(([q, i]) => {
    const li = el('li'), head = el('div', null, 'q'), opts = el('div', null, 'opts'), acts = el('div', null, 'row');
    head.append(el('small', q.topic), q.q);
    q.options.forEach((o, k) => { const s = el('span', o, k + 1 === q.answer ? 'yes' : ''); if (k + 1 === q.answer) s.title = 'Right answer'; opts.append(s); });
    const edit = el('button', 'Edit', 'soft'), del = el('button', 'Delete', 'soft');
    edit.onclick = () => openForm(i);
    del.onclick = () => list.length === 1 ? say('The game needs at least one question.', false) : change(list.filter((_, k) => k !== i), 'Question deleted.');
    acts.append(edit, del); li.append(head, acts, opts); return li;
  }));
  $('none').hidden = !!hits.length; $('more').hidden = hits.length <= shown;
}
$('find').oninput = $('topic').onchange = () => { shown = 60; draw(); };
$('more').onclick = () => { shown += 60; draw(); };

/* upload */
function review(texts) {
  $('uploadError').hidden = true; $('review').hidden = true;
  try { upload = sortUpload(texts.flatMap(t => { const d = readJson(t); const a = Array.isArray(d) ? d : d?.questions; if (!Array.isArray(a)) throw new Error('This file has no list of questions in it.'); return a; }), list); }
  catch (e) { $('uploadError').textContent = e.message; $('uploadError').hidden = false; return; }
  const { fresh, repeated, bad } = upload, good = fresh.length + repeated.length;
  $('reviewTitle').textContent = fresh.length ? `${count(fresh.length)} ready to add` : 'Nothing new to add';
  $('reviewText').textContent = [repeated.length && `${repeated.length} already in the game (skipped).`, bad.length && `${bad.length} with a problem (left out):`].filter(Boolean).join(' ') || 'Every question in the file is fine.';
  $('badList').hidden = !bad.length;
  $('badList').replaceChildren(...bad.map(b => { const li = el('li'), q = el('span', b.q || `Question ${b.number}`); q.dir = 'auto'; li.append(el('b', `${b.number}. ${b.error}`), q); return li; }));
  $('addAll').hidden = !fresh.length; $('addAll').textContent = `Add ${count(fresh.length)}`;
  $('replaceAll').hidden = !good; $('replaceAll').textContent = `Delete the old ones and use only this file (${good})`;
  $('review').hidden = false; $('review').scrollIntoView({ block: 'nearest' });
}
const done = () => { $('review').hidden = true; upload = null; $('pasteText').value = ''; $('paste').hidden = true; };
$('addAll').onclick = async () => { const n = upload.fresh; if (await change([...list, ...n], `${count(n.length)} added.`)) done(); };
$('replaceAll').onclick = async () => { const n = [...upload.repeated, ...upload.fresh]; if (await change(n, `The game now has only this file: ${count(n.length)}.`)) done(); };
$('cancelReview').onclick = done;
const files = async f => { if (f.length) review(await Promise.all([...f].map(x => x.text()))); $('file').value = ''; };
$('file').onchange = () => files($('file').files);
for (const t of ['dragover', 'dragleave', 'drop']) addEventListener(t, e => { e.preventDefault(); $('drop').classList.toggle('over', t === 'dragover'); if (t === 'drop') files(e.dataTransfer.files); });
$('showPaste').onclick = () => { $('paste').hidden = !$('paste').hidden; if (!$('paste').hidden) $('pasteText').focus(); };
$('readPaste').onclick = () => review([$('pasteText').value]);

async function copy(text, message) {
  try { await navigator.clipboard.writeText(text); say(message, false); }
  catch { $('paste').hidden = false; $('pasteText').value = text; $('pasteText').select(); say('Copy the selected text.', false); }
}
$('ask').onclick = () => copy(`Make me a JSON file with 50 new questions in Kurdish Sorani for my TikTok LIVE quiz game. Topic: (write your topic here).
Use exactly this format:
[
{"topic":"وەرزش","q":"مۆندیالی ٢٠٢٢ لە کام وڵات بوو؟","options":["ڕووسیا","قەتەر","ئەڵمانیا","ژاپۆن"],"answer":2}
]
Rules: exactly 4 different answers, only one is right. "answer" is the number of the right one, from 1 to 4. Question up to ${LIMITS.question} letters (short is better), answers up to ${LIMITS.option} letters, topic up to ${LIMITS.topic} letters. Only facts that are certain and do not change. No emoji. Give me the file as questions.json.`, 'Copied. Paste it to Claude and write your topic.');
$('save').textContent = hasServer() ? 'Download all' : 'Copy all';
$('save').onclick = () => {
  if (!hasServer()) return copy(toJson(list), 'All questions copied.');
  const a = el('a'); a.href = URL.createObjectURL(new Blob([toJson(list)], { type: 'application/json' })); a.download = 'kurdguess-questions.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

/* one question by hand */
$('fopts').replaceChildren(...[1, 2, 3, 4].map(n => { const l = el('label'), r = el('input'), t = el('input'); r.type = 'radio'; r.name = 'right'; r.value = n; r.ariaLabel = `Answer ${n} is right`; t.id = 'fo' + n; t.className = 'kurd'; t.maxLength = LIMITS.option; t.ariaLabel = `Answer ${n}`; t.placeholder = n; l.append(r, t); return l; }));
function openForm(i) {
  editing = i; const q = list[i] || { q: '', topic: $('topic').value, options: ['', '', '', ''], answer: 1 };
  $('formTitle').textContent = i < 0 ? 'New question' : 'Edit question'; $('formError').textContent = '';
  $('fq').value = q.q; $('ft').value = q.topic; q.options.forEach((o, k) => { $('fo' + (k + 1)).value = o; }); document.querySelector(`[name=right][value="${q.answer}"]`).checked = true;
  $('form').hidden = false; $('form').scrollIntoView({ block: 'center' }); $('fq').focus({ preventScroll: true });
}
$('new').onclick = () => openForm(-1);
$('cancelForm').onclick = () => { $('form').hidden = true; };
$('form').onsubmit = async e => {
  e.preventDefault();
  const { ok, error } = checkQuestion({ q: $('fq').value, topic: $('ft').value, options: [1, 2, 3, 4].map(n => $('fo' + n).value), answer: document.querySelector('[name=right]:checked').value });
  const twice = ok && list.some((q, i) => i !== editing && sameKey(q.q) === sameKey(ok.q));
  $('formError').textContent = error || (twice ? 'This question is already in the game.' : ''); if (error || twice) return;
  if (await change(editing < 0 ? [...list, ok] : list.map((q, i) => i === editing ? ok : q), 'Question saved.')) $('form').hidden = true;
};

try { list = await loadQuestions(); draw(); } catch { $('total').textContent = 'The questions could not be loaded. Is the game server running?'; }
