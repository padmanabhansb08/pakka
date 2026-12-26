import test from 'node:test';
import assert from 'node:assert/strict';
import { loanFacts, loanStory } from '../public/loan.mjs';
import { examples } from '../public/core.mjs';
import { cases } from '../cases.mjs';

const values = terms => Object.fromEntries(Object.entries(loanFacts(terms).found).map(([k, v]) => [k, v.value]));
const full = { principal:100000, fee:2000, payment:8885, months:12 };

test('loan figures are read from the English and Tamil samples, with their lines', () => {
  assert.deepEqual(values(examples.loan.terms), full);
  assert.deepEqual(values(examples.tamil.terms), full);
  assert.equal(loanFacts(examples.loan.terms).found.fee.line, 2);
});
test('the story states the same cost as the calculator', () => {
  const { story } = loanStory(examples.loan.terms);
  assert.equal(story.text, 'You receive ₹98,000. You repay ₹1,06,620. The loan costs you ₹8,620, a real rate of 17.06% a year.');
  assert.equal(story.summary, 'This loan costs you ₹8,620. Leave out the fee, and the same loan can be quoted as “6.62% flat”.');
  assert.deepEqual(story.numbers, examples.loan.numbers);
  assert.ok(Math.abs(story.flat - .0662) < 1e-9);
  assert.match(loanStory(examples.tamil.terms, 'ta-IN').story.text, /₹98,000.*₹1,06,620.*17\.06%/);
});
test('table rows, Hindi, years, percentages and one-line terms are read', () => {
  assert.deepEqual(values('Loan amount | Rs. 1 lakh\nProcessing fee | 2% of loan amount\nMonthly instalment | ₹8,885 x 12'), full);
  assert.deepEqual(values('1. लोन राशि: ₹1,00,000।\n2. प्रोसेसिंग शुल्क ₹2,000।\n3. मासिक किस्त ₹8,885, कुल 12 किस्तें।'), full);
  assert.deepEqual(values('Loan amount: ₹1,00,000. Processing fee: ₹2,000. EMI: ₹8,885. Tenure: 1 year.'), full);
  assert.equal(values('Loan amount ₹1,00,000\nProcessing fee: Nil').fee, 0);
});
test('penalties and early closure never stand in for the fee, EMI or term', () => {
  const extra = '\nLate EMI charge | ₹450\nForeclosure allowed after 6 EMIs\nEMI bounce charge | ₹590\nPrepayment charge | 3% of outstanding principal amount';
  assert.deepEqual(values(examples.loan.terms + extra), full);
});
test('a figure stated two ways or with a limit is unclear, and gives no story', () => {
  for (const line of ['EMI: ₹9,200', 'Processing fee: ₹3,000', 'Tenure: 18 months', 'Loan amount: ₹90,000']) {
    const got = loanStory(examples.loan.terms + '\n' + line);
    assert.equal(got.unclear.length, 1, line);
    assert.equal(got.story, null, line);
  }
  assert.equal(loanFacts('Processing fee: up to ₹5,000').unclear[0].name, 'fee');
});
test('missing figures are named, and no other sample yields a story', () => {
  assert.deepEqual(loanStory('Loan amount: ₹1,00,000\nEMI: ₹8,885').missing, ['fee', 'months']);
  for (const [name, c] of Object.entries(cases)) if (!['loan', 'tamil'].includes(name)) assert.equal(loanStory(c.terms).story, null, name);
});
test('GST, other charges and a floating rate are disclosed', () => {
  const got = loanStory('Loan amount ₹1,00,000\nProcessing fee ₹2,000 plus 18% GST\nEMI ₹8,885\nTenure 12 months\nDocumentation charge ₹1,180\nInterest is floating');
  assert.deepEqual(got.notes, ['gst', 'other', 'floating']);
  assert.match(got.story.text, /GST on the fee is not included/);
});
test('payments below the amount received are reported, not priced', () => {
  const got = loanStory('Loan amount ₹1,00,000\nProcessing fee ₹2,000\nEMI ₹885\nTenure 12 months');
  assert.equal(got.story, null);
  assert.match(got.problem, /cover the amount/);
});

test('conditions, choices, ranges and other payment periods never give a story', () => {
  const doc = (fee, emi, term) => ['Loan amount ₹1,00,000', fee, emi, term].join('\n');
  const F = 'Processing fee ₹2,000', E = 'EMI ₹8,885', M = 'Tenure 12 months';
  assert.ok(loanStory(doc(F, E, M)).story);
  for (const terms of [
    doc(F, 'Quarterly instalment ₹26,000', M), doc(F, 'EMI ₹2,300 per week', 'Tenure 48 months'), doc(F, 'Weekly instalment ₹8,885', M),
    doc('Processing fee 2% of loan amount, minimum ₹5,000', E, M), doc('Processing fee ₹2,000 or 3%, whichever is higher', E, M),
    doc('Processing fee will not be waived', E, M), doc('Processing fee is not refundable', E, M),
    doc('Processing fee: Nil if taken online, else ₹2,000', E, M), doc('Processing fee: Nil for existing customers', E, M),
    doc('प्रोसेसिंग शुल्क वापस नहीं होगा', E, M), doc(F, E, 'Tenure 12 to 36 months'), doc(F, E, M + '\nLoan period lock-in 6 months'),
    doc(F, E + '\nAn EMI holiday of 3 months', M), doc(F, E + '\nTotal of all EMIs ₹1,06,620', M), doc(F, 'EMI ₹5,000 for first 6 months\nEMI ₹12,770 for next 6 months', ''),
    'Example: for a loan amount of ₹1,00,000, EMI ₹8,885, tenure 12 months\n' + F, doc(F, E, M).replace('₹1,00,000', '$1,00,000')
  ]) assert.equal(loanStory(terms).story, null, terms);
});
test('the key facts statement layout is read', () => {
  const kfs = 'Sanctioned loan amount (in Rupees) | 1,00,000\nLoan term (year/months/days) | 12 months\nNumber of EPIs | 12\nEPI (₹) | 8,885\nProcessing fees | One-time | ₹2,000\nAnnual Percentage Rate (APR) (%) | 11.98%';
  assert.deepEqual(values(kfs), full);
});
test('a fee taken "from the loan amount" is not read as the loan amount', () => {
  const doc = (fee, loan = 'Loan amount: ₹1,00,000') => [loan, fee, 'EMI: ₹8,885', 'Tenure: 12 months'].join('\n');
  for (const fee of ['A processing fee of ₹2,000 is deducted from the loan amount.',
    'Processing fee: ₹2,000 (deducted from loan amount)',
    'Processing fee ₹2,000 will be deducted from your sanctioned loan amount at disbursal.',
    'प्रोसेसिंग शुल्क ₹2,000 लोन राशि से काटा जाएगा।',
    'செயலாக்கக் கட்டணம் ₹2,000 கடன் தொகையிலிருந்து கழிக்கப்படும்.']) assert.deepEqual(values(doc(fee)), full, fee);
  const alone = loanStory(doc('Processing fee ₹2,000 is deducted from the loan amount.', 'Offer letter'));
  assert.deepEqual(alone.missing, ['principal']);
  assert.equal(alone.story, null);
  // Here the sentence does state an amount, and it disagrees with the line above.
  assert.equal(loanStory(doc('Processing fee ₹2,000 is deducted from the loan amount of ₹90,000.')).story, null);
});
test('insurance priced without the word premium is still disclosed', () => {
  const terms = 'Loan amount ₹1,00,000\nProcessing fee ₹2,000\nEMI ₹8,885\nTenure 12 months\n';
  for (const line of ['Credit life insurance of ₹2,400 is mandatory for this loan.', 'Loan insurance: Rs. 2,400'])
    assert.deepEqual(loanStory(terms + line).notes, ['other'], line);
  assert.deepEqual(loanStory(terms + 'Insurance cover of ₹5,00,000 is included at no cost.').notes, []);
});
test('figures written together in one sentence are read', () => {
  const F = 'Processing fee: ₹2,000';
  for (const terms of [
    'The loan amount of ₹1,00,000 is repayable in 12 monthly instalments of ₹8,885.\n' + F,
    'Loan amount of Rs. 1,00,000 shall be repaid in 12 equated monthly instalments of Rs. 8,885 each.\n' + F,
    'Processing fee of ₹2,000 on a loan amount of ₹1,00,000.\nEMI: ₹8,885\nTenure: 12 months',
    'Loan amount ₹1,00,000 with a processing fee of ₹2,000 and EMI of ₹8,885 for 12 months.',
    'Your personal loan of ₹1,00,000 is repayable in 12 EMIs of ₹8,885.\n' + F,
    'Loan amount ₹1,00,000 with processing fee of 2% and 12 EMIs of ₹8,885.',
    'लोन राशि ₹1,00,000 है और मासिक किस्त ₹8,885 है और अवधि 12 महीने है।\n' + F,
    'கடன் தொகை ₹1,00,000 மற்றும் மாதத் தவணை ₹8,885, 12 தவணைகள்.\n' + F
  ]) assert.deepEqual(values(terms), full, terms);
});
test('a sentence whose amounts cannot all be placed gives no story', () => {
  const rest = 'Processing fee: ₹2,000\nEMI: ₹8,885\nTenure: 12 months';
  for (const terms of [
    '₹1,00,000 loan amount ₹2,000 processing fee ₹8,885 EMI for 12 months',
    'Loan amount ₹1,00,000 and EMI ₹8,885 and ₹9,100 for 12 months\nProcessing fee: ₹2,000',
    'Loan amount of ₹1,00,000 or more is repayable in 12 instalments of ₹8,885.\nProcessing fee: ₹2,000',
    'The processing fee on the loan amount of ₹1,00,000 is ₹2,000.\nEMI: ₹8,885\nTenure: 12 months',
    'EMI on loan amount: ₹8,885\nProcessing fee: ₹2,000\nTenure: 12 months',
    'A top-up loan of ₹50,000 is available.\n' + rest,
    'A top-up loan of ₹50,000, repayable in 6 months, is available.\n' + rest,
    'Your old loan of ₹40,000 will be closed and repaid.\n' + rest,
    'Your old loan of ₹40,000 is repaid in full.\n' + rest
  ]) assert.equal(loanStory(terms).story, null, terms);
});
test('a total is never read as the monthly instalment', () => {
  const base = 'Loan amount: ₹1,00,000\nProcessing fee: ₹2,000\nTenure: 24 months\n';
  for (const line of ['Total interest paid through EMIs: ₹12,000', 'Total of all EMIs: ₹1,12,000',
    'Sum of all instalments: ₹1,12,000', 'Interest paid through EMIs: ₹12,000', 'कुल किस्त भुगतान: ₹1,12,000'])
    assert.equal(loanStory(base + line).story, null, line);
  // "Total" next to a count of instalments is not a total amount.
  assert.ok(loanStory(base + 'EMI ₹4,700. Total 24 instalments.').story);
});
