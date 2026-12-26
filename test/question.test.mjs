// The questions to the agent are built by code from the verdict and the document's line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentQuestion, spokenReport, spokenWords, speechLanguage, speechLanguages } from '../public/core.mjs';
import { sarvam } from '../sarvam.mjs';

const terms = '1.1 Loan amount: ₹1,00,000.\n2.1 A processing fee of ₹2,000 is deducted upfront.';
const item = (verdict, quoted = true) => ({ claim:'There’s no processing fee', verdict, ...(quoted ? { line:2, quote:terms.split('\n')[1] } : {}) });

test('a contradicted promise is quoted against the line, and the agent is asked which is right', () => {
  assert.equal(agentQuestion(item('contradicted'), 'en-IN', terms),
    'You said: “There’s no processing fee”.\nThe document says (line 2): “2.1 A processing fee of ₹2,000 is deducted upfront.”\nWhich one is correct?');
});
test('a promise that is not mentioned asks where it is written, and for it in writing', () => {
  assert.match(agentQuestion(item('missing', false), 'en-IN', terms), /where it is written, or confirm it in writing\.$/);
});
test('an unclear promise asks for the exact clause to be explained', () => {
  const question = agentQuestion(item('review'), 'en-IN', terms);
  assert.match(question, /^The document says \(line 2\): “2\.1 A processing fee of ₹2,000 is deducted upfront\.”\n/);
  assert.match(question, /Please explain it in writing\.$/);
});
test('a supported promise gets no question', () => {
  for (const language of speechLanguages) assert.equal(agentQuestion(item('supported'), language, terms), '');
});
test('every language has its own question, and copies the amount exactly', () => {
  for (const verdict of ['contradicted', 'missing', 'review']) {
    const asked = speechLanguages.map(language => agentQuestion(item(verdict, verdict !== 'missing'), language, terms));
    assert.equal(new Set(asked).size, speechLanguages.length, verdict);
    for (const question of asked) {
      assert.doesNotMatch(question, /undefined/);
      if (verdict !== 'missing') assert.ok(question.includes('“2.1 A processing fee of ₹2,000 is deducted upfront.”'), question);
    }
  }
});
test('Listen reads a question for every promise but a supported one, and drops quotes before promises', () => {
  const report = [item('contradicted'), { claim:'Your EMI is ₹8,885', verdict:'supported' }, item('missing', false)];
  const text = spokenReport(report, 'en-IN', terms);
  assert.equal(text.split(spokenWords['en-IN'].ask).length - 1, 2);
  assert.match(text, /Your EMI is ₹8,885\. Supported\. There/);
  assert.match(text, /is deducted upfront/);
  const short = spokenReport(report, 'en-IN', terms, 200);
  assert.doesNotMatch(short, /is deducted upfront/);
  assert.equal(short.split(spokenWords['en-IN'].ask).length - 1, 2);
});
test('105B is asked only to list the promises, and a result carries no question', async () => {
  const sent = [];
  const client = sarvam('k', async (url, init) => {
    const body = JSON.parse(init.body);
    sent.push(body);
    return new Response(JSON.stringify(url.includes('chat') ? { choices:[{ message:{ content:JSON.stringify({ claims:[{ claim:'No fee' }] }) } }] } : { answers:{} }));
  });
  const [row] = await client.check({ pitch:'No fee.', terms });
  assert.ok(!('question' in row));
  assert.doesNotMatch(sent[0].messages[0].content, /question/i);
  assert.deepEqual(Object.keys(sent[0].response_format.json_schema.schema.properties.claims.items.properties), ['claim']);
  assert.equal(speechLanguage([row.claim]), 'en-IN');
});
