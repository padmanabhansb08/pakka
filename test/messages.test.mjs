import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { translate } from '../public/i18n.mjs';
import { lengthProblem, loanCost } from '../public/core.mjs';

const source = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const translated = text => { for (const lang of ['hi', 'ta']) assert.notEqual(translate(text, lang), text, lang + ': ' + text); };
// Quoted sentences: a capital first and a closing mark. Short button labels are listed by name below.
const sentences = code => [...code.matchAll(/'((?:[A-Z]|\.txt)[^'\n]* [^'\n]*[.…?])'/g)].map(m => m[1]);
// Only a developer calling the server by hand can see these.
const internal = ['Not found.', 'Expected JSON.', 'Invalid JSON.', 'Choose a dubbing job.'];

test('every error the server can show has Hindi and Tamil', async () => {
  let found = 0;
  for (const file of ['sarvam.mjs', 'ask.mjs', 'voice.mjs', 'server.mjs'])
    for (const [, text] of (await source(file)).matchAll(/(?:new Problem\(|error:)'([^'\n]+)'(?=[,)}])/g))
      if (!internal.includes(text)) { translated(text); found++; }
  assert.ok(found > 40, String(found));
});
test('every sentence and label the page can show has Hindi and Tamil', async () => {
  for (const module of ['app','call','client','compare','dashboard','offers','verification','viewer']) {
    for (const text of sentences(await source('public/'+module+'.mjs'))) translated(text);
  }
  const html = await source('public/index.html');
  for (const [, , text] of html.matchAll(/(aria-label|title)="([^"]+)"/g)) if (text !== 'Language') translated(text);
  for (const label of ['Analysis settings', 'Use demo mode', 'Enable Sarvam mode', 'Record a pitch', 'Type the pitch', 'Close', 'Select a document',
    'English', 'Tamil', 'Hindi', 'Other Indian languages', 'Try the file again', 'Try the recording again',
    'Calculation and sources', 'No matches', 'Fee cap', 'Couldn’t identify']) translated(label);
});
test('sentences with values are translated, and keep the values', () => {
  const prism = 'Prism’s top choice was “Contradicted” (96.4% model probability). This is not a measure of accuracy.';
  assert.match(translate(prism, 'hi'), /“उलटा लिखा है”.*96\.4%/);
  assert.match(translate(prism, 'ta'), /“முரண்படுகிறது”.*96\.4%/);
  const kept = translate('The written terms changed. Still using the loan amount, upfront fee and monthly EMI you entered. Check against the new terms.', 'hi');
  assert.match(kept, /लोन राशि, शुरुआती फीस और मासिक EMI/);
  for (const text of [lengthProblem('a'.repeat(5001), 'b'), lengthProblem('a', 'b'.repeat(18002)),
    'Sarvam returned 503 on completions, so try again in a minute; nothing you typed was lost.']) translated(text);
  for (const values of [[1000, 1000, 10, 2], [1000, 0, 1, 2], [1, 0, 1e9, 2]]) assert.throws(() => loanCost(...values), error => (translated(error.message), true));
});
