import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { examples, labels, linesOf, reviewQuestion, writtenRequest } from '../public/core.mjs';
import { questionProblem } from '../sarvam.mjs';
import { translate } from '../public/i18n.mjs';

const { pitch, terms, saved } = examples.loan;

test('the saved report still matches the sample it was run on', () => {
  const lines = linesOf(terms);
  assert.equal(saved.length, 3);
  for (const item of saved) {
    assert.ok(pitch.includes(item.claim), item.claim);
    assert.ok(Object.hasOwn(labels, item.verdict));
    if (item.verdict === 'missing') assert.equal(item.quote, '');
    else assert.equal(item.quote, lines[item.line - 1].text, item.claim);
    assert.ok(item.question === reviewQuestion(item.claim) || questionProblem(item.question, item.claim, pitch) === '', item.question);
  }
  assert.match(writtenRequest(saved, terms), /2\.1 A processing fee of ₹2,000/);
});
test('the page labels the saved report in all three interface languages', async () => {
  assert.match(await readFile(new URL('../public/index.html', import.meta.url), 'utf8'), /<p id="savedNote" hidden>Saved result from a real check<\/p>/);
  for (const language of ['hi', 'ta'])
    assert.notEqual(translate('Saved result from a real check', language), 'Saved result from a real check', language);
});
