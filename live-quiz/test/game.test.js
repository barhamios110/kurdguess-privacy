import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAnswer } from '../public/answer.js';
import { sortUpload, readJson } from '../public/questions.js';
import { toPlayer, chatText, cleanUsername } from '../tiktok.js';

test('numbers in every script', () => {
  const o = ['هەولێر', 'سلێمانی', 'دهۆک', 'کەرکووک'];
  for (const [s, n] of [['4', 4], ['٤', 4], ['۴', 4], ['4️⃣', 4], [' 2 ', 2], ['444', 4], ['3 3 3', 3], ['وەڵام 3', 3], ['1❤️', 1],
    ['سلێمانی', 2], ['كەركووك', 4], ['5', 0], ['0', 0], ['14', 0], ['1 یان 2', 0], ['سڵاو', 0], ['', 0], ['❤️', 0]])
    assert.equal(parseAnswer(s, o), n, s);
});
test('a written answer that is itself a number', () => {
  const o = ['١', '٢', '٧', '١٢'];
  assert.equal(parseAnswer('12', o), 4);
  assert.equal(parseAnswer('٧', o), 3);
  assert.equal(parseAnswer('4', o), 4);
});
test('every question that comes with the game is complete', () => {
  const qs = JSON.parse(readFileSync(new URL('../public/questions.json', import.meta.url)));
  const { fresh, repeated, bad } = sortUpload(qs);
  assert.deepEqual([fresh.length, repeated, bad], [qs.length, [], []]);
});
test('an uploaded file is sorted into new, repeated and wrong', () => {
  const q = { topic: 'a', q: 'پرسیار ١؟', options: ['1', '2', '3', '4'], answer: 2 };
  const r = sortUpload({ questions: [q, { ...q, q: 'پرسیار 1' }, { ...q, q: 'b', answer: '3' }, { ...q, q: 'c', answer: 5 }, { ...q, q: 'd', options: ['1', '2'] },
    { ...q, q: 'e', options: ['x', 'X', 'y', 'z'] }, { ...q, q: 'f'.repeat(91) }, null, { ...q, q: 'old' }] }, [{ q: 'Old?' }]);
  assert.deepEqual(r.fresh.map(x => [x.q, x.answer]), [['پرسیار ١؟', 2], ['b', 3]]);
  assert.equal(r.repeated.length, 2);
  assert.deepEqual(r.bad.map(x => x.number), [4, 5, 6, 7, 8]);
  assert.throws(() => sortUpload({}));
});
test('pasted text', () => {
  assert.deepEqual(readJson('```json\n[1]\n```'), [1]);
  assert.deepEqual(readJson('\uFEFF[1]'), [1]);
  assert.throws(() => readJson('[1,'));
});
test('TikTok messages, new and old field names', () => {
  const url = 'https://p16.tiktokcdn.com/a.webp';
  assert.deepEqual(toPlayer({ id: '7', displayId: 'a', nickname: 'Aram', avatarThumb: { urlList: [url] } }), { id: '7', name: 'Aram', avatarUrl: url });
  assert.deepEqual(toPlayer({ userId: '7', uniqueId: 'a', nickname: '', profilePicture: { url: [url] } }), { id: '7', name: 'a', avatarUrl: url });
  assert.equal(toPlayer(undefined), null);
  assert.equal(chatText({ content: '4' }), '4');
  assert.equal(chatText({ comment: '4' }), '4');
});
test('usernames', () => {
  assert.equal(cleanUsername('@me.krd'), 'me.krd');
  assert.equal(cleanUsername('https://www.tiktok.com/@me/live'), 'me');
  assert.equal(cleanUsername('a b'), null);
});
