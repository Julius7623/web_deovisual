import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

test('public reviews reuse cached results for equivalent page requests', async () => {
  const entries = new Map();
  globalThis.caches = {default: {
    async match(key) { return entries.get(key.url)?.clone(); },
    async put(key, response) { entries.set(key.url, response); }
  }};
  let reads = 0;
  const env = {DB: {
    prepare() { return {bind() { return this; }}; },
    async batch() {
      reads++;
      return [
        {results: [{n: 1, avg: 5}]},
        {results: [{id: 1, name: 'Dimas', rating: 5, text: 'Sangat bagus', created_at: 1}]}
      ];
    }
  }};
  const pending = [];
  const ctx = {waitUntil(promise) { pending.push(promise); }};
  const first = await worker.fetch(new Request('https://example.com/api/reviews'), env, ctx);
  assert.equal((await first.json()).count, 1);
  await Promise.all(pending);
  const second = await worker.fetch(new Request('https://example.com/api/reviews?offset=0&limit=6'), env, ctx);
  assert.equal((await second.json()).items[0].rating, 5);
  assert.equal(reads, 1);
  delete globalThis.caches;
});
