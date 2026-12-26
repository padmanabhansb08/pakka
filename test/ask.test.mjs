import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam, addsNoAmount } from '../sarvam.mjs';
import { AGENT, MESSAGES } from '../ask.mjs';
import { makeServer } from '../server.mjs';

const terms = 'A processing fee of ₹2,000 is deducted upfront.\nA foreclosure charge of 4% applies to the outstanding principal.';
const events = object => ': ping\n' + [{ type:'start' }, { type:'text-delta', delta:'Words outside the schema, which are not used.' },
  { type:'data-output', data:{ output:object, mode:'forced_tool' } }, { type:'finish' }]
  .map(e => 'data: ' + JSON.stringify(e)).join('\n\n') + '\n\ndata: [DONE]\n';
function service(said, { existing = false, failReply = false } = {}) {
  const calls = [];
  const client = sarvam('secret', async (url, options) => {
    const path = url.replace('https://chat.sarvamclaw.sarvam.ai', '');
    calls.push({ path:options.method + ' ' + path, body:options.body && JSON.parse(options.body), auth:options.headers.Authorization });
    const json = body => new Response(JSON.stringify(body));
    if (path === '/v2/agents' && options.method === 'GET') return json({ data:existing ? [{ id:'ag1', name:AGENT }] : [] });
    if (path === '/v2/agents') return json({ id:'ag1' });
    if (path === '/v1/conversations') return json({ id:'s1' });
    if (path === '/v1/responses') return failReply ? new Response('', { status:500 }) : new Response(events(said));
    return json({});
  });
  return { calls, client, ask:question => client.ask({ terms, question }) };
}

test('the agent is made once, without tools, and each session is deleted', async () => {
  const { calls, ask } = service({ answer:'You pay 4% of what you still owe.', lines:[2] });
  assert.deepEqual(await ask('What if I close early?'), { answer:'You pay 4% of what you still owe.', note:'', quotes:[{ line:2, text:'A foreclosure charge of 4% applies to the outstanding principal.' }] });
  await ask('And again?');
  const paths = calls.map(c => c.path);
  assert.equal(paths.filter(p => p === 'POST /v2/agents').length, 1);
  assert.equal(paths.filter(p => p === 'DELETE /v1/conversations/s1').length, 2);
  const made = calls.find(c => c.path === 'POST /v2/agents').body;
  assert.equal(made.settings.model, 'sarvam-105b');
  assert.equal(made.settings.tool_choice, 'none');
  assert.ok(Object.values(made.settings.builtin_tools).every(on => on === false));
  assert.ok(calls.every(c => c.auth === 'Bearer secret'));
});
test('an agent already on the account is reused', async () => {
  const { calls, ask } = service({ answer:'Yes, ₹2,000.', lines:[1] }, { existing:true });
  await ask('Is there a fee?');
  assert.ok(!calls.some(c => c.path === 'POST /v2/agents'));
});
test('an answer with an amount that is not on its lines is not shown', async () => {
  for (const answer of ['You pay ₹4,000.', 'You pay 5%.', 'x'.repeat(701), '']) {
    const got = await service({ answer, lines:[2] }).ask('?x');
    assert.deepEqual([got.answer, got.note, got.quotes.length], ['', MESSAGES.unchecked, 1], answer);
  }
  assert.ok(addsNoAmount(terms, 'The fee is ₹2,000 and the charge is 4%.'));
});
test('with no line to point to, the agent’s wording is not shown', async () => {
  for (const lines of [[], [99]]) {
    const got = await service({ answer:'Probably free.', lines }).ask('Is it free?');
    assert.deepEqual(got, { answer:'', note:MESSAGES.none, quotes:[] });
  }
});
test('a failed reply is reported and the session is still deleted', async () => {
  const { calls, ask } = service({}, { failReply:true });
  await assert.rejects(ask('Anything?'), /returned 500/);
  assert.ok(calls.some(c => c.path === 'DELETE /v1/conversations/s1'));
  await assert.rejects(service({}).ask(''), /your question/);
  await assert.rejects(service({ nonsense:true }).ask('x?'), /no usable answer/);
});
test('the ask route exists', async () => {
  const server = makeServer('k', { ask:async () => ({ answer:'ok' }) });
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  const base = 'http://127.0.0.1:' + server.address().port;
  const r = await fetch(base + '/api/ask', { method:'POST', headers:{ origin:base, 'x-pakka-consent':'yes', 'content-type':'application/json' }, body:'{}' });
  assert.deepEqual(await r.json(), { answer:'ok' });
  server.close();
});
