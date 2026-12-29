// Every line in a speech bubble has its recording, and every recording lies inside its sound file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { SPOKEN } from '../public/spoken.js';
import { JOBS } from '../public/jobs.js';
const main = readFileSync(new URL('../public/main.js', import.meta.url), 'utf8'), from = main.indexOf('const LINES = ') + 14, LINES = (0, eval)(`(${main.slice(from, main.indexOf('\n};', from) + 2)})`);
const DRIVER = 'ice cone bump crash jump drift fell back rope sheep goat cow hen'.split(' '), GUEST = ['guest', 'hello', 'bye'];
test('every line can be heard from everybody who says it', () => {
  const missing = []; for (const kind in LINES) for (const line of LINES[kind]) for (const who of GUEST.includes(kind) ? ['woman', 'man'] : DRIVER.includes(kind) ? ['jaha'] : ['aha', 'jaha']) if (!SPOKEN[who][line]) missing.push(`${who}: ${line}`);
  assert.deepEqual(missing, []);
});
test('the recordings follow each other and end inside the file', () => {
  for (const who in SPOKEN) {
    let at = 0; for (const [line, [start, length]] of Object.entries(SPOKEN[who])) { assert.ok(start >= at + .1, `${who} ${line} overlaps`); assert.ok(length > .3 && length < 5, `${who} ${line} ${length}`); at = start + length; }
    const seconds = statSync(new URL(`../public/say-${who}.mp3`, import.meta.url)).size * 8 / 56000; assert.ok(seconds >= at && seconds < at + 1, `${who} ${seconds} ${at}`);
  }
});
test('every customer can be heard on the phone, and nobody sounds like a mouse', () => {
  for (const j of JOBS) { assert.ok(SPOKEN[j.person.woman ? 'woman' : 'man'][j.call], `${j.id} ${j.call}`); assert.ok(j.person.pitch >= .8 && j.person.pitch <= 1.35, j.id); }
});
