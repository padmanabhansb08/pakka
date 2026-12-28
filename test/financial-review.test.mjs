import test from 'node:test';
import assert from 'node:assert/strict';
import {loanStory} from '../public/loan.mjs';
import {impactFor} from '../public/insights.mjs';
import {compareOffers, priceOffer} from '../public/offers.mjs';
import {createVerification, loanAnnotations} from '../public/verification.mjs';
import {percentagePaise} from '../amounts.mjs';

const terms = (fee, principal='50,000') =>
  'Loan amount ₹'+principal+'\nProcessing fee '+fee+'\nEMI ₹9,000\nTenure 12 months';
const claim = (quote, pitch='No processing fee') =>
  ({verdict:'contradicted', line:2, quote, claim:pitch});

test('only the lower of the percentage fee and its cap is deducted', () => {
  for (const [principal,uncapped,value] of [['50,000',1000,1000],['75,000',1500,1500],['1,00,000',2000,1500]]) {
    const facts = loanStory(terms('2% of the loan amount, capped at ₹1,500',principal));
    const fee = facts.found.fee;
    assert.deepEqual([fee.uncapped,fee.cap,fee.value],[uncapped,1500,value]);
    assert.equal(facts.story.received,facts.found.principal.value-value);
    assert.equal(impactFor(claim(fee.quote),facts).delta,value);
  }
});

test('percentage fees round half a paisa up consistently in the card and the pitch', () => {
  const facts = loanStory(terms('0.29%','50,050'));
  assert.equal(facts.found.fee.value,145.15);
  assert.equal(facts.story.received,49904.85);
  const fixed = loanStory(terms('₹200','50,050'));
  const difference = impactFor(claim(fixed.found.fee.quote,'Processing fee 0.29%'),fixed);
  assert.equal(difference.promised,145.15);
  assert.equal(difference.delta,54.85);
});

test('the percentage calculation accepts decimal and tiny rates and rejects unsafe amounts',()=>{
  assert.equal(percentagePaise(150.5,1),151);
  assert.equal(percentagePaise(100.01,2.5),250);
  assert.equal(percentagePaise(1e7,1e-7),1);
  for (const invalid of [NaN,Infinity,-1,Number.MAX_VALUE]) {
    assert.ok(Number.isNaN(percentagePaise(50000,invalid)));
  }
  const invalid = loanStory(terms('999999999999%'));
  assert.equal(invalid.story,null);
  assert.ok(!invalid.found.fee);
});

test('different caps need review even when both would give the same fee', () => {
  const facts = loanStory(terms('2% capped at ₹1,500')+'\nProcessing fee 2% capped at ₹2,000');
  assert.equal(facts.story,null);
  assert.deepEqual(loanAnnotations(facts).filter(row=>row.kind==='review').map(row=>row.line),[2,5]);
  assert.equal(impactFor(claim('Processing fee 2% capped at ₹1,500'),facts),null);
});

test('recurring, deferred and ambiguous fees cannot become upfront deductions', () => {
  for (const fee of ['₹200 monthly','₹200 collected weekly','₹100 once every 3 months','₹100 collected every quarter',
    '₹200 recurring','₹200 collected with the first EMI','₹200 हर महीने','₹200 மாதந்தோறும்',
    '2% capped at ₹1,500 after 3 months','2% + ₹500','₹200 + ₹200','1% + 1%',
    'capped at ₹1,500','2% or ₹500, whichever is higher']) {
    const facts = loanStory(terms(fee));
    assert.equal(facts.story,null,fee);
    assert.ok(facts.unclear.some(field=>field.name==='fee'),fee);
    assert.equal(impactFor(claim('Processing fee '+fee),facts),null,fee);
  }
});

test('a monthly EMI in the same row does not make the upfront fee recurring', () => {
  const facts = loanStory('Loan amount ₹50,000, processing fee ₹500, monthly EMI ₹4,500 for 12 months.');
  assert.deepEqual(facts.story?.numbers,[50000,500,4500,12]);
});

test('a separate GST percentage discloses excluded tax and stops a ranking', () => {
  for (const fee of ['2% capped at ₹1,500 plus 18% GST','2% plus GST @ 18%','2%\nGST on processing fee: 18%','2% (GST not included)']) {
    const facts = loanStory(terms(fee));
    assert.equal(facts.story?.numbers[1],1000,fee);
    assert.deepEqual(facts.notes,['gst'],fee);
    const values = [priceOffer(facts.story.numbers),priceOffer([50000,500,9000,12])];
    assert.ok(compareOffers(values,[facts.notes,[]]).reason);
  }
  assert.deepEqual(loanStory(terms('₹1,000 inclusive of 18% GST')).notes,[]);
});

test('savings reconcile the fee and EMI against the runner-up in paise', () => {
  const values = [[100000,2000,8885,12],[100000,2000.25,8884.97,12],[100000,3000,8900,12]].map(priceOffer);
  const result = compareOffers(values);
  assert.deepEqual(result.winners,[1]);
  assert.equal(result.runnerUp,0);
  assert.equal(result.saving,0.11);
  assert.equal(result.feeSaving,-0.25);
  assert.equal(result.paymentSaving,0.03);
  assert.deepEqual(result.differences,[0.11,0,1180.11]);
});

test('ties, incomplete offers, different terms and exclusions cannot imply a unique winner', () => {
  const a = priceOffer([100000,2000,8885,12]);
  const b = priceOffer([100000,800,8985,12]);
  assert.deepEqual(compareOffers([a,b]).winners,[0,1]);
  for (const other of [null,priceOffer([90000,2000,8885,12]),priceOffer([100000,2000,8885,14])]) {
    assert.ok(compareOffers([a,other]).reason);
  }
  for (const note of ['floating','gst','other']) assert.ok(compareOffers([a,b],[[],[note]]).reason);
});

test('photo checks are scoped to the field, line and current document', () => {
  const verification = createVerification({});
  const facts = loanStory(terms('₹1,000'));
  const matches = Object.entries(facts.found).map(([name,field])=>({name,line:field.line,status:'matched'}));
  verification.reset(true);
  assert.equal(verification.pending(facts),true);
  verification.record(matches.slice(1));
  assert.equal(verification.pending(facts),true);
  verification.record(matches);
  assert.equal(verification.pending(facts),false);
  verification.edited();
  assert.equal(verification.pending(facts),true);
  verification.record([...matches,{...matches[0],status:'mismatch'}]);
  assert.equal(verification.pending(facts),true);
  verification.record([null,...matches.slice(1)]);
  assert.equal(verification.pending(facts),true);
  verification.reset(false);
  assert.equal(verification.pending(facts),false);
});
