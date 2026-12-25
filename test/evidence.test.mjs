import test from 'node:test';
import assert from 'node:assert/strict';
import { sarvam, readPages, locate } from '../sarvam.mjs';
import { tableText } from '../tables.mjs';

const verdict={choice:'contradicted',probabilities:{contradicted:.97,supported:.01,review:.01,missing:.01}};
function checker(claim) {
  return sarvam('sample',async url=>Response.json(url.includes('chat') ?
    {choices:[{finish_reason:'stop',message:{content:JSON.stringify({claims:[{claim,question:'What is the fee?'}]})}}]} :
    {answers:{v0:verdict,l0_0:{choice:'L1',probabilities:{L1:.95}}}}));
}
const terms='A processing fee of ₹2,000 is deducted upfront.';

test('punctuation and spacing changes by the model keep the verdict and the original wording',async()=>{
  const pitch='There’s no processing fee.';
  for(const claim of ['There’s no processing fee',"There's no processing fee","there's no  processing fee.",'There`s no\nprocessing fee']) {
    const rows=await checker(claim).check({pitch,terms});
    assert.deepEqual(rows.map(r=>[r.claim,r.verdict]),[['There’s no processing fee','contradicted']],claim);
  }
});
test('changed words, changed amounts and cut-off numbers are still rejected',async()=>{
  const pitch='Your EMI is ₹8,885. Interest is 12.5% a year.';
  for(const claim of ['Your EMI is ₹8,888','Your EMI is ₹8','Your EMI is ₹8,88','885','Interest is 12','5% a year','Your EMI will be ₹8,885',''])
    assert.equal(locate(pitch,claim),'',claim);
  const rows=await checker('Your EMI is ₹8').check({pitch,terms});
  assert.ok(rows.every(r=>r.verdict==='review'));
});
test('claims with symbols are matched literally, including Indian scripts',()=>{
  assert.equal(locate('Pay 0% (no-cost) EMI!','pay 0% (no–cost) emi'),'Pay 0% (no-cost) EMI');
  assert.equal(locate('Pay 100 now','Pay 1.0 now'),'');
  assert.equal(locate('மாதத் தவணை ₹8,885. இலவசம்.','மாதத் தவணை ₹8,885.'),'மாதத் தவணை ₹8,885');
  assert.equal(locate('कोई प्रोसेसिंग फीस नहीं है।','कोई प्रोसेसिंग फीस नहीं है'),'कोई प्रोसेसिंग फीस नहीं है');
});

test('tables become one readable line per row',()=>{
  const html='<table border="1"><thead><tr><th>Charge</th><th>When</th><th>Amount</th></tr></thead><tbody>'+
    '<tr><td>Processing fee</td><td>Upfront</td><td><b>₹2,000</b></td></tr>\n<tr><td>Late &amp; bounce<br>charges</td><td></td><td>&#8377;500</td></tr></tbody></table>';
  assert.equal(tableText(html),'Charge | When | Amount\nProcessing fee | Upfront | ₹2,000\nLate & bounce charges | | ₹500');
});
test('merged cells keep their label on every row they cover',()=>{
  const html='<table><tr><td colspan="3">Key facts</td></tr><tr><td rowspan="2">Fees</td><td>Processing</td><td>₹2,000</td></tr><tr><td>Insurance</td><td>₹900</td></tr><tr><td>EMI</td><td colspan=2>₹8,885</td></tr></table>';
  assert.equal(tableText(html),'Key facts\nFees | Processing | ₹2,000\nFees | Insurance | ₹900\nEMI | ₹8,885');
});
test('table conversion never drops text or fuses a footnote onto an amount',()=>{
  assert.equal(tableText('Before <table><caption>Charges</caption><tr><td>Fee</td><td>₹2,000<sup>1</sup></td></tr></table> After'),
    'Before\nCharges\nFee | ₹2,000 [1]\nAfter');
  assert.equal(tableText('<table><tr><td>Fee<td>₹2,000<tr><td>EMI<td>₹8,885'),'Fee | ₹2,000\nEMI | ₹8,885');
  assert.equal(tableText('<table><tr><td>Term < 5 years</td><td>&lt;b&gt; &unknown;</td></tr></table>'),'Term < 5 years | <b> &unknown;');
  assert.equal(tableText('<table><tr><td>Fees<table><tr><td>Stamp</td><td>₹100</td></tr></table></td><td>Upfront</td></tr></table>'),'Fees Stamp ₹100 | Upfront');
  assert.equal(tableText('Rate < 12% and fee > ₹100'),'Rate < 12% and fee > ₹100');
  assert.equal(tableText('<table><tr><td rowspan="999999999" colspan="999999999">A</td></tr></table>'),'A');
});
test('scanned tables reach the check as separate citable lines',()=>{
  const blocks=[{reading_order:1,text:'Key Fact Statement'},{reading_order:2,layout_tag:'table',text:'<table><tr><td>Processing fee</td><td>₹2,000</td></tr><tr><td>EMI</td><td>₹8,885</td></tr></table>'}];
  assert.equal(readPages({status:'completed',documents:[{page_count:1,pages:[{page_num:1,status:'completed',blocks}]}]}),
    '[Page 1]\nKey Fact Statement\nProcessing fee | ₹2,000\nEMI | ₹8,885');
  const empty=[{reading_order:1,text:'<table><tr><td></td></tr></table>'}];
  assert.throws(()=>readPages({status:'completed',documents:[{page_count:1,pages:[{page_num:1,blocks:empty}]}]}),/unreadable/);
});
