import test from 'node:test';
import assert from 'node:assert/strict';
import { speechLanguage, claimLanguage, voicedLanguages, reviewQuestion, sameLanguage, writtenRequest } from '../public/core.mjs';
import { read } from '../amounts.mjs';
import { sarvam, questionProblem } from '../sarvam.mjs';

const claim = 'ইয়াত কোনো প্ৰক্ৰিয়াকৰণ মাচুল নাই';

test('Assamese is told apart from Bengali and answered in Assamese', () => {
  assert.equal(speechLanguage([claim]), 'as-IN');
  assert.equal(speechLanguage(['কোনো মাচুল নালাগে']), 'as-IN');
  assert.equal(speechLanguage(['কোনো প্রসেসিং ফি নেই']), 'bn-IN');
  assert.equal(speechLanguage(['টাকা ফেরত পাবেন, কোনো চার্জ নাই']), 'bn-IN');
  assert.ok(sameLanguage(reviewQuestion(claim), claim));
  assert.match(writtenRequest([{ claim, verdict:'missing' }], ''), /^নমস্কাৰ/);
});
test('a short Assamese promise follows the rest of its pitch', () => {
  const short = 'ইএমআই ₹8,885';
  assert.equal(claimLanguage(short, claim + '। ' + short), 'as-IN');
  assert.equal(claimLanguage(short), 'bn-IN');
  assert.match(reviewQuestion(short, claim + '। ' + short), /প্ৰতিশ্ৰুতি/);
});
test('a question with a word broken at a virama is not used', () => {
  assert.equal(questionProblem('ইয়াত কোনো প্ৰক্-ৰিয়াকৰণ মাচুল আছে নেকি?', claim), 'garbled');
  assert.equal(questionProblem('ইয়াত কোনো প্ৰক্ৰিয়াকৰণ মাচুল আছে নেকি?', claim), '');
});
test('a short Assamese promise with an Assamese word needs no help from the rest', () => {
  for (const short of ['ইএমআই হৈছে ₹8,885', 'কোনো মাচুল নাই', 'মাহে কিমান দিম', 'এক টকাও নিদিলে লাগিব'])
    assert.equal(speechLanguage([short]), 'as-IN', short);
  for (const bengali of ['কোনো মাশুল নেই', 'টাকা দিতে লাগিবে না', 'ইএমআই হয়েছে ₹8,885'])
    assert.equal(speechLanguage([bengali]), 'bn-IN', bengali);
});
test('Assamese amounts are read with their scale and currency', () => {
  const [amount] = read('মাচুল ২ হাজাৰ টকা').amounts;
  assert.deepEqual([amount.value, amount.unit], [2000, '₹']);
});
test('Listen is refused for Assamese without a call, since Bulbul has no voice for it', async () => {
  let calls = 0;
  const service = sarvam('k', async () => { calls++; return new Response('{"audios":["x"]}'); });
  assert.ok(!voicedLanguages.includes('as-IN'));
  await assert.rejects(service.speak({ text:claim, language:'as-IN' }), /not available for Assamese/);
  assert.equal(calls, 0);
});
