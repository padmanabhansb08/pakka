import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam, REASONS } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';

const terms = '1.1 A processing fee of ₹2,000 is deducted upfront.\n2.1 Calls may be made to references.';
const photo = 'data:image/jpeg;base64,/9j/4AAQ';
const answer = (choice, p = .97) => ({ choice, probabilities:Object.fromEntries(['supported','contradicted','missing','review'].map(k => [k, k === choice ? p : (1-p)/3])) });
const line = id => ({ choice:id, probabilities:{ [id]:.95 } });
const reply = body => new Response(JSON.stringify(body));
// One promise. Prism cites "row" and gives "prism"; Clef is whatever the test says.
function service({ claim = 'No processing fee', row = 'L1', prism = 'contradicted', clef }) {
  const asked = [];
  const client = sarvam('k', async (url, init) => {
    const body = JSON.parse(init.body);
    if (url.includes('chat')) return reply({ choices:[{ message:{ content:JSON.stringify({ claims:[{ claim, question:'Is there a fee?' }] }) } }] });
    if (body.model === 'clef') { asked.push(body); return clef(body); }
    return reply({ answers:{ v0:answer(prism), l0_0:line(row) } });
  }, async () => {});
  return { asked, check:async extra => (await client.check({ pitch:claim + '.', terms, ...extra }))[0] };
}

test('red is shown only when Prism and Clef agree', async () => {
  const agreed = service({ clef:() => reply({ answers:{ v0:answer('contradicted', .7) } }) });
  const red = await agreed.check();
  assert.deepEqual([red.verdict, red.confirmed, red.line, red.reason], ['contradicted', true, 1, undefined]);
  assert.equal(agreed.asked.length, 1);
  assert.equal(agreed.asked[0].model, 'clef');
  assert.ok(!('temperature' in agreed.asked[0]) && !('images' in agreed.asked[0]));
  assert.deepEqual(Object.keys(agreed.asked[0].questions), ['v0']);
  for (const other of [answer('supported'), answer('missing'), answer('review'), answer('contradicted', .4)]) {
    const item = await service({ clef:() => reply({ answers:{ v0:other } }) }).check();
    assert.deepEqual([item.verdict, item.reason, item.line], ['review', REASONS.disagreed, 1]);
    assert.notEqual(item.question, 'Is there a fee?');
  }
});
test('a Clef failure never leaves an unconfirmed red', async () => {
  for (const clef of [() => new Response('{}', { status:500 }), () => new Response('{}', { status:422 }), () => { throw Error('network'); },
    () => reply({}), () => reply({ answers:{ v0:{ choice:'contradicted' } } }), () => new Response('not json')]) {
    const item = await service({ clef }).check();
    assert.deepEqual([item.verdict, item.reason], ['review', REASONS.failed]);
  }
});
test('Clef is not asked when nothing is contradicted', async () => {
  const { asked, check } = service({ prism:'supported', clef:() => { throw Error('should not be called'); } });
  assert.equal((await check()).verdict, 'supported');
  assert.equal(asked.length, 0);
});
test('a photo goes to Clef, which must see the cited amount in it', async () => {
  const seen = noul => service({ clef:() => reply({ answers:{ v0:answer('contradicted'), ...(noul === undefined ? {} : { a0:{ noul } }) } }) });
  const match = seen(.96);
  assert.equal((await match.check({ photo })).verdict, 'contradicted');
  assert.deepEqual(match.asked[0].images, [photo]);
  assert.match(match.asked[0].questions.a0.instructions, /₹2,000/);
  const wrong = await seen(.05).check({ photo });
  assert.deepEqual([wrong.verdict, wrong.reason], ['review', REASONS.photo]);
  const silent = await seen(undefined).check({ photo });
  assert.deepEqual([silent.verdict, silent.reason], ['review', REASONS.failed]);
});
test('a line with no amount gets no amount question', async () => {
  const { asked, check } = service({ claim:'We never call anyone', row:'L2', clef:() => reply({ answers:{ v0:answer('contradicted') } }) });
  assert.equal((await check({ photo })).verdict, 'contradicted');
  assert.deepEqual(Object.keys(asked[0].questions), ['v0']);
});
test('only an inline JPEG or PNG is accepted as the photo', async () => {
  const { asked, check } = service({ clef:() => reply({}) });
  for (const bad of ['https://example.com/a.jpg', 'data:text/html;base64,AAAA', 'data:image/jpeg;base64,' + 'A'.repeat(2800000), 7])
    await assert.rejects(check({ photo:bad }), /photo could not be read/);
  assert.equal(asked.length, 0);
});
test('a check may carry a photo, and other requests may not grow', async () => {
  const got = [];
  const server = makeServer('k', { check:async data => { got.push(data.photo.length); return []; }, speak:async () => ({}) });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  const base = 'http://127.0.0.1:' + server.address().port;
  const send = (id, data) => fetch(base + '/api/' + id, { method:'POST', headers:{ origin:base, 'x-pakka-consent':'yes', 'content-type':'application/json' }, body:JSON.stringify(data) });
  assert.equal((await send('check', { photo:'A'.repeat(500000) })).status, 200);
  assert.equal((await send('speak', { text:'A'.repeat(500000) })).status, 413);
  assert.deepEqual(got, [500000]);
  server.close();
});
