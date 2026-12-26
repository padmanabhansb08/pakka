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

test('without a photo Clef is never asked and Prism decides', async () => {
  for (const prism of ['contradicted', 'supported']) {
    const { asked, check } = service({ prism, clef:() => { throw Error('should not be called'); } });
    const item = await check();
    assert.deepEqual([item.verdict, item.line, item.reason, item.photoChecked], [prism, 1, undefined, undefined]);
    assert.equal(asked.length, 0);
  }
});
test('a photo goes to Clef, which must see the cited amount in it', async () => {
  const seen = noul => service({ clef:() => reply({ answers:{ a0:{ noul } } }) });
  const match = seen(.96), red = await match.check({ photo });
  assert.deepEqual([red.verdict, red.photoChecked, red.reason], ['contradicted', true, undefined]);
  assert.equal(match.asked[0].model, 'clef');
  assert.ok(!('temperature' in match.asked[0]));
  assert.deepEqual(match.asked[0].images, [photo]);
  assert.deepEqual(Object.keys(match.asked[0].questions), ['a0']);
  assert.match(match.asked[0].questions.a0.instructions, /₹2,000/);
  const wrong = await seen(.05).check({ photo });
  assert.deepEqual([wrong.verdict, wrong.reason, wrong.line], ['review', REASONS.photo, 1]);
  assert.notEqual(wrong.question, 'Is there a fee?');
});
test('a supported line is checked against the photo too', async () => {
  const seen = noul => service({ prism:'supported', clef:() => reply({ answers:{ a0:{ noul } } }) });
  const right = await seen(.96).check({ photo });
  assert.deepEqual([right.verdict, right.photoChecked, right.reason], ['supported', true, undefined]);
  const misread = seen(.05), item = await misread.check({ photo });
  assert.deepEqual([item.verdict, item.reason, item.line], ['review', REASONS.photo, 1]);
  assert.match(item.reason, /may have been misread/);
  assert.notEqual(item.question, 'Is there a fee?');
  assert.equal(misread.asked.length, 1);
});
test('when Clef does not answer, the verdict stays and is marked unchecked', async () => {
  for (const clef of [() => new Response('{}', { status:500 }), () => new Response('{}', { status:422 }), () => { throw Error('network'); },
    () => reply({}), () => reply({ answers:{ a0:{} } }), () => reply({ answers:{ a0:{ noul:2 } } }), () => new Response('not json')])
    for (const prism of ['contradicted', 'supported']) {
      const item = await service({ prism, clef }).check({ photo });
      assert.deepEqual([item.verdict, item.photoUnchecked, item.photoChecked, item.reason], [prism, true, undefined, undefined]);
    }
});
test('every amount is asked about in one request', async () => {
  const lines = 'A processing fee of ₹2,000 is deducted upfront.\nThe EMI is ₹7,250 per month.';
  const claims = ['No processing fee', 'EMI is ₹7,250'], asked = [];
  const client = sarvam('k', async (url, init) => {
    const body = JSON.parse(init.body);
    if (url.includes('chat')) return reply({ choices:[{ message:{ content:JSON.stringify({ claims:claims.map(claim => ({ claim, question:'Is that so?' })) }) } }] });
    if (body.model === 'clef') { asked.push(body); return reply({ answers:{ a0:{ noul:.97 }, a1:{ noul:.02 } } }); }
    return reply({ answers:{ v0:answer('contradicted'), l0_0:line('L1'), v1:answer('supported'), l1_0:line('L2') } });
  }, async () => {});
  const results = await client.check({ pitch:claims.join('. ') + '.', terms:lines, photo });
  assert.equal(asked.length, 1);
  assert.deepEqual(Object.keys(asked[0].questions), ['a0', 'a1']);
  assert.deepEqual(results.map(r => r.verdict), ['contradicted', 'review']);
});
test('Clef is not asked about a promise that is neither contradicted nor supported', async () => {
  const { asked, check } = service({ prism:'review', clef:() => { throw Error('should not be called'); } });
  assert.equal((await check({ photo })).verdict, 'review');
  assert.equal(asked.length, 0);
});
test('a line with no amount gets no amount question', async () => {
  const { asked, check } = service({ claim:'We never call anyone', row:'L2', clef:() => { throw Error('should not be called'); } });
  assert.equal((await check({ photo })).verdict, 'contradicted');
  assert.equal(asked.length, 0);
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
