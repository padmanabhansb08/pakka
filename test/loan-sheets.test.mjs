// 25 fictional loan sheets, labelled before the reader saw them, and the ordinary sentences
// that the rules added for them must leave alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sheets } from '../loan-sheets.mjs';
import { loanStory } from '../public/loan.mjs';

for (const sheet of sheets) test('loan sheet: ' + sheet.name, () => {
  const got = loanStory(sheet.terms);
  assert.deepEqual(got.story?.numbers ?? null, sheet.card);
  for (const note of sheet.card ? sheet.notes : []) assert.ok(got.notes.includes(note), note);
});
test('ordinary sentences do not take the card away', () => {
  const loan = sheets[0].terms;
  for (const line of ['The EMI of ₹8,885 is payable on the 5th of every month.', 'EMIs are collected from your bank account every month.',
    'Any part payment is adjusted against the outstanding loan.', 'You get a free health check worth ₹500.', 'Amount disbursed: ₹1,00,000',
    'Net amount disbursed: ₹98,000', 'You will receive ₹98,000 in your account.'])
    assert.deepEqual(loanStory(loan + '\n' + line).story?.numbers, [100000, 2000, 8885, 12], line);
});
test('money held back in another way gives no figure, in Hindi and Tamil too', () => {
  const loan = sheets[0].terms;
  for (const line of ['Advance EMI: ₹8,885', 'Two EMIs are deducted upfront.', 'You will receive ₹90,000.', 'This loan will close your existing loan.',
    'पहली किस्त अग्रिम ली जाएगी।', 'पुराने लोन की राशि इसमें से काट ली जाएगी।', 'முதல் தவணை முன்பணமாக பிடித்தம் செய்யப்படும்.'])
    assert.equal(loanStory(loan + '\n' + line).story, null, line);
});
