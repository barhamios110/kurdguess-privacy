// Two computer players finish every job of one place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { whole } from './play.js';
import { PLACES } from '../public/jobs.js';
export function finish(n) {
  for (const j of PLACES[n].jobs) test(`${PLACES[n].name}, ${j.who}: house, road and workshop can all be finished`, async () => {
    const r = await whole(j); assert.ok(r.a.won && r.b.won && r.c.won, r.text); assert.ok(r.bill.total > 0 && r.bill.stars >= 1, JSON.stringify(r.bill));
  });
}
