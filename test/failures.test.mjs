// Every failure says, in one sentence, what to do next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam, readPages } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';

const oneSentence = text => {
  assert.equal(text.split(/[.!?] (?=\p{Lu})/u).length, 1, text);
  assert.match(text, /(?:so|or) /, text);
};
const message = async promise => { try { await promise; } catch (e) { return e.message; } throw Error('did not fail'); };
const none = async () => {};

test('a busy or failing Sarvam says when to try again', async () => {
  for (const [status, words] of [[429, /wait a minute/], [502, /try again in a minute/], [503, /try again in a minute/]]) {
    const text = await message(sarvam('k', async () => new Response('{}', { status }), none).speak({ text:'hello' }));
    oneSentence(text);
    assert.match(text, words);
  }
  const offline = await message(sarvam('k', async () => { throw Error('network'); }, none).speak({ text:'hello' }));
  oneSentence(offline);
});
test('an unreadable photo or page says to try a sharper one or paste the text', async () => {
  const page = { status:'completed', documents:[{ page_count:1, pages:[{ page_num:1, status:'completed', blocks:[] }] }] };
  const text = await message(Promise.resolve().then(() => readPages(page)));
  oneSentence(text);
  assert.match(text, /sharper photo or paste/);
  const photo = await message(sarvam('k', none, none).check({ pitch:'No fee.', terms:'Fee ₹5', photo:'data:image/gif;base64,AA' }));
  oneSentence(photo);
});
test('a silent recording says to record again or type', async () => {
  const text = await message(sarvam('k', async () => new Response('{"transcript":""}'), none).transcribe(new File(['x'], 'a.webm', { type:'audio/webm' })));
  oneSentence(text);
  assert.match(text, /record again .* or type the pitch/);
});
test('too many requests, a full day and a busy server each say what to do', async t => {
  let release;
  const slow = new Promise(done => { release = done; });
  const run = async (options, service) => {
    const server = makeServer('k', service, { publicHost:'demo.test', ...options });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    t.after(() => server.close());
    return () => fetch('http://127.0.0.1:' + server.address().port + '/api/check', { method:'POST',
      headers:{ Origin:'https://demo.test', 'X-Pakka-Consent':'yes', 'Content-Type':'application/json' }, body:'{}' });
  };
  for (const options of [{ perVisitor:1 }, { perDay:1 }]) {
    const send = await run(options, { check:async () => [] });
    assert.equal((await send()).status, 200);
    const refused = await send();
    assert.equal(refused.status, 429);
    oneSentence((await refused.json()).error);
  }
  let started = 0;
  const send = await run({}, { check:async () => { started++; await slow; return []; } });
  const waiting = [send(), send(), send(), send()];
  while (started < 4) await new Promise(done => setImmediate(done));
  const fifth = await send();
  assert.equal(fifth.status, 429);
  oneSentence((await fifth.json()).error);
  release();
  await Promise.all(waiting);
});
