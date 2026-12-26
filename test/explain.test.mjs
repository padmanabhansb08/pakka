import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam, sameAmounts } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';

const line = '4.1 A foreclosure charge of 4% applies to the outstanding principal.';
function service(content) {
  const sent = [];
  const client = sarvam('k', async (url, options) => {
    sent.push({ url, body:JSON.parse(options.body) });
    return new Response(JSON.stringify({ choices:[{ message:{ content } }] }));
  });
  return { sent, client };
}

test('a quoted line is explained by an open model, with "foreclosure" spelled out', async () => {
  const { sent, client } = service('If you close the loan early, you pay 4% of what you still owe.');
  assert.deepEqual(await client.explain({ text:line, language:'en-IN' }), { text:'If you close the loan early, you pay 4% of what you still owe.' });
  assert.ok(sent[0].url.endsWith('/v2/chat/completions'));
  assert.equal(sent[0].body.model, 'gemma4');
  assert.deepEqual(JSON.parse(sent[0].body.messages[1].content), { line:'A early loan closure charge of 4% applies to the outstanding principal.' });
});
test('an explanation that changes, drops or adds an amount is not shown', async () => {
  for (const wrong of ['You pay 5% if you close early.', 'You pay a fee if you close early.', 'You pay 4% or ₹500 if you close early.', '', 'x'.repeat(601),
    'अगर आप लोन जल्दी बंद करते हैं तो 4% देना होगा।'])
    await assert.rejects(service(wrong).client.explain({ text:line, language:'en-IN' }), /not shown/, wrong);
  assert.equal((await service('अगर आप लोन जल्दी बंद करते हैं तो 4% देना होगा।').client.explain({ text:line, language:'hi-IN' })).text.includes('4%'), true);
});
test('an amount may be repeated or reordered in an explanation', () => {
  assert.ok(sameAmounts('Fee ₹2,000 and EMI ₹8,885.', 'Your EMI is ₹8,885. The fee is ₹2,000, so ₹2,000 comes off first.'));
  assert.ok(!sameAmounts('Fee 4% of ₹4.', 'Fee ₹4 of ₹4.'));
});
test('the explain route exists and unknown languages are refused', async () => {
  const { sent, client } = service('x');
  await assert.rejects(client.explain({ text:line, language:'fr-FR' }), /supported language/);
  assert.equal(sent.length, 0);
  const server = makeServer('k', { explain:async () => ({ text:'ok' }) });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  const base = 'http://127.0.0.1:' + server.address().port;
  const r = await fetch(base + '/api/explain', { method:'POST', headers:{ origin:base, 'x-pakka-consent':'yes', 'content-type':'application/json' }, body:'{}' });
  assert.deepEqual(await r.json(), { text:'ok' });
  server.close();
});
