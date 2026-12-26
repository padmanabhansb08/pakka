import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam, sameFigures } from '../sarvam.mjs';
import { makeServer } from '../server.mjs';

const line = '2.1 A processing fee of ₹2,000 is deducted upfront.';
const answering = (translated_text, sent = []) => sarvam('k', async (url, options) => {
  sent.push({ url, body:JSON.parse(options.body) });
  return new Response(JSON.stringify({ translated_text }), { status:200 });
});

test('a quoted line is translated with Sarvam, amounts intact', async () => {
  const sent = [], out = '₹2,000 का प्रोसेसिंग शुल्क पहले ही काट लिया जाता है।';
  assert.deepEqual(await answering(out, sent).translate({ text:line, language:'hi-IN' }), { text:out });
  assert.equal(sent[0].url, 'https://api.sarvam.ai/translate');
  // The clause number is not sent.
  assert.deepEqual(sent[0].body, { input:line.slice(4), source_language_code:'en-IN', target_language_code:'hi-IN', model:'sarvam-translate:v1' });
});
test('a translation that changes, drops or adds an amount is not shown', async () => {
  for (const wrong of ['₹20,000 का शुल्क कटता है।', 'शुल्क पहले ही कटता है।', '₹2,000 और ₹500 का शुल्क कटता है।', '2,000% का शुल्क कटता है।', ''])
    await assert.rejects(answering(wrong).translate({ text:line, language:'hi-IN' }), /not shown/, wrong);
});
test('a unit of time may be spelled out, but not changed', () => {
  assert.ok(sameFigures('12 monthly instalments of ₹8,885.', '₹8,885 की 12 महीने की किस्तें।'));
  assert.ok(sameFigures('4% of the outstanding principal', '4 प्रतिशत'));
  for (const [before, after] of [['Cancel within 30 days.', '30 महीने के भीतर रद्द करें।'], ['Tenure 12 months', 'अवधि 12 साल'], ['A 4% charge', '₹4 का शुल्क']])
    assert.equal(sameFigures(before, after), false, after);
});
test('word endings stuck to a number do not change it, but a scale word does', () => {
  assert.ok(sameFigures('12 instalments of ₹8,885.', '₹8,885-এর 12টি কিস্তি।'));
  assert.ok(sameFigures('12 instalments of ₹8,885.', '₹8,885ના 12 માસિક હપ્તા.'));
  assert.equal(sameFigures('A fee of ₹5', 'ফি ₹5লাখ'), false);
});
test('only other supported languages and short lines are sent', async () => {
  let calls = 0;
  const service = sarvam('k', async () => { calls++; });
  await assert.rejects(service.translate({ text:line, language:'fr-FR' }), /supported language/);
  await assert.rejects(service.translate({ text:line, language:'en-IN' }), /supported language/);
  await assert.rejects(service.translate({ text:'x'.repeat(2001), language:'hi-IN' }), /line to translate/);
  assert.equal(calls, 0);
});
test('foreclosure is sent as closing the loan early', async () => {
  const sent = [];
  await answering('4% शुल्क', sent).translate({ text:'5. A foreclosure charge of 4% applies.', language:'hi-IN' });
  assert.equal(sent[0].body.input, 'A early loan closure charge of 4% applies.');
});
test('the server offers translation only with consent', async () => {
  const server = makeServer('k', { translate:async data => ({ text:data.language }) });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = consent => fetch(base + '/api/translate', { method:'POST', headers:{ origin:base, 'content-type':'application/json', ...consent }, body:'{"text":"a","language":"ta-IN"}' });
  assert.equal((await post({})).status, 403);
  assert.deepEqual(await (await post({ 'x-pakka-consent':'yes' })).json(), { text:'ta-IN' });
  server.close();
});
