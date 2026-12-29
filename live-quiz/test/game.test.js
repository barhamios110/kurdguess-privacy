import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAnswer } from '../public/answer.js';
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
test('every question is complete', () => {
  const qs = JSON.parse(readFileSync(new URL('../public/questions.json', import.meta.url)));
  assert.ok(qs.length >= 50);
  assert.equal(new Set(qs.map(q => q.q)).size, qs.length);
  for (const q of qs) {
    assert.equal(new Set(q.options).size, 4, q.q);
    assert.ok(q.options.every(o => o && o.length <= 16), q.q);
    assert.ok([1, 2, 3, 4].includes(q.answer), q.q);
    assert.ok(q.topic && q.q.length <= 62, q.q);
  }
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
