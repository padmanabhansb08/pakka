// Regression tests for the third review of 25 December 2026. AI and OCR replies are simulated.
import test from 'node:test';
import assert from 'node:assert/strict';
import { examples, localCheck, splitPitch } from '../public/core.mjs';
import { readPages } from '../sarvam.mjs';

const verdicts=pitch=>localCheck(pitch,examples.loan.terms).map(r=>r.verdict);

test('T01 reported: a restriction on the next line gives the same single result',()=>{
  for(const rest of ['Limited to the first month.','Exclusively for the first month.','only for the first month.','limited to the first month.','Only for the first month.'])
    for(const gap of [' ','\n','\r\n','\n\n']) assert.deepEqual(verdicts('Your EMI is ₹8,885'+gap+rest),['review'],JSON.stringify(gap+rest));
});
// "/" marks the line break.
test('T01 dependent lines stay with their promise',()=>{
  for(const text of [
  'Your EMI is ₹8,885/Limited to the first month',
  'Your EMI is ₹8,885/limited to the first month',
  'Your EMI is ₹8,885/Exclusively for the first month',
  'Your EMI is ₹8,885/Restricted to salaried people',
  'Your EMI is ₹8,885/Payable from month four',
  'Your EMI is ₹8,885/Applicable to new customers',
  'Your EMI is ₹8,885/Solely for the first month',
  'Your EMI is ₹8,885/Initially, then it rises',
  'Your EMI is ₹8,885/Thereafter ₹12,000',
  'Your EMI is ₹8,885/After that it becomes ₹12,000',
  'Your EMI is ₹8,885/This is only for the first month',
  'Your EMI is ₹8,885/It applies to the first month',
  'Your EMI is ₹8,885/The rate is valid until March',
  'Your EMI is ₹8,885/The EMI is valid only for the first month',
  'Your EMI is ₹8,885/EMI valid for the first month',
  'Your EMI is ₹8,885/First month only',
  'Your EMI is ₹8,885/First three months',
  'Your EMI is ₹8,885/New customers only',
  'Your EMI is ₹8,885/Introductory price',
  'Your EMI is ₹8,885/Offer ends in March',
  'Your EMI is ₹8,885/Conditions apply',
  'Your EMI is ₹8,885/*Conditions apply',
  'Your EMI is ₹8,885/- only for the first month',
  'Your EMI is ₹8,885/• Limited to the first month',
  'Your EMI is ₹8,885/(Limited to the first month)',
  'Your EMI is ₹8,885/Salaried employees',
  'Your EMI is ₹8,885/₹12,000 from month four',
  'Your EMI is ₹8,885/Excluding GST',
  'Your EMI is ₹8,885/Not including GST',
  'Your EMI is ₹8,885/Sirf pehle mahine ke liye',
  'Your EMI is/₹8,885',
  'You will not get/Free insurance',
  'You will not get/free insurance',
  'You cannot claim/free insurance',
  'There is no/free insurance',
  'This does not mean/Insurance is free',
  'If you renew/Insurance is free',
  'As long as you are a member/Insurance is free',
  'No processing fee/Only if you take insurance',
  'Insurance is free/While you are employed with us',
  'Insurance is free/Provided you pay yearly',
  'Insurance is free/Until 31 March',
  'मासिक किस्त ₹8,885 है/सिर्फ पहले महीने के लिए',
  'मासिक किस्त ₹8,885 है/Limited to the first month',
  'மாதத் தவணை ₹8,885/ஆறு மாதங்கள் வரைதான் இது பொருந்தும்']) assert.equal(splitPitch(text.replace(/\/(?!month)/g,'\n')).length,1,text);
});
test('T01 independent lines stay separate',()=>{
  for(const text of [
  'Your EMI is ₹8,885/You get free insurance',
  'Your EMI is ₹8,885/Insurance is free',
  'Your EMI is ₹8,885/There is no processing fee',
  'Your EMI is ₹8,885/No processing fee',
  'Your EMI is ₹8,885/Free insurance',
  'Your EMI is ₹8,885/First month free',
  'Your EMI is ₹8,885/Monthly statements are free',
  'Your EMI is ₹8,885/You can withdraw anytime',
  'Your EMI is ₹8,885/You can withdraw only after five years',
  'Your EMI is ₹8,885/This card has no annual fee',
  'Your EMI is ₹8,885/The processing fee is ₹500',
  'Your EMI is ₹8,885/your insurance is free',
  'No processing fee/free insurance',
  'No processing fee/Free insurance',
  'No processing fee/EMI ₹8,885',
  'No processing fee/Your EMI is ₹8,885',
  'No processing fee/Cashless treatment',
  'No processing fee/Guaranteed 12% returns',
  'No processing fee/12% returns guaranteed',
  'There is no processing fee/Your EMI is ₹8,885/You get free insurance',
  'You’re guaranteed 12% returns/You can withdraw anytime/You have 30 days to cancel',
  'If you renew, insurance is free/There is no fee',
  'कोई शुल्क नहीं है/EMI ₹8,885 है',
  'கட்டணம் கிடையாது/மாதத் தவணை ₹8,885',
  '- No fee/- Free insurance',
  '1. No fee/2. Free insurance']) assert.equal(splitPitch(text.replace(/\//g,'\n')).length,text.split('/').length,text);
  assert.deepEqual(verdicts('There is no processing fee\nYour EMI is ₹8,885\nYou get free insurance'),['contradicted','supported','missing']);
});
test('T01 fragments after a full stop or semicolon stay with their promise',()=>{
  for(const [text,count] of [['Your EMI is ₹8,885. Limited to the first month.',1],['No processing fee. Only if you take insurance.',1],['Your EMI is ₹8,885; limited to the first month',1],['मासिक किस्त ₹8,885 है। सिर्फ पहले महीने के लिए।',1],
    ['100% safe. First month free.',2],['Your EMI is ₹8,885. After five years you can withdraw.',2],['There is no fee. If you pay yearly, you get 2% off.',2],['Is there a fee? Only for the first month.',2],['No fee; free card; low EMI',3]])
    assert.equal(splitPitch(text).length,count,text);
});
test('T06 only a text status of "completed" verifies a page',()=>{
  const scan=(page,extra={},job={})=>({status:'completed',...job,documents:[{page_count:1,pages:[{page_num:1,...page,blocks:page.blocks??[{text:'Fee ₹500',reading_order:1}]}],...extra}]});
  assert.equal(readPages(scan({status:'completed'})),'[Page 1]\nFee ₹500');
  assert.equal(readPages(scan({status:'completed'},{status:'completed',partial:false},{usage:{pages_failed:0}})),'[Page 1]\nFee ₹500');
  const refused={status:422};
  for(const page of [{},{status:null},{status:['completed']},{status:{toString:()=>'completed'}},{status:'COMPLETED'},{status:'processing'},{status:'cancelled'},{status:'partially_completed'},{status:''},{status:true}])
    assert.throws(()=>readPages(scan(page)),refused,JSON.stringify(page));
  assert.throws(()=>readPages(scan({status:'completed'},{status:'partially_completed'})),refused);
  assert.throws(()=>readPages(scan({status:'completed'},{partial:true})),refused);
  assert.throws(()=>readPages(scan({status:'completed'},{},{usage:{pages_failed:1}})),refused);
  assert.throws(()=>readPages(scan({status:'completed',blocks:[{text:['Fee'],reading_order:1}]})),refused);
  const two=scan({status:'completed'},{page_count:2});
  two.documents[0].pages.push({page_num:2,blocks:[{text:'EMI ₹900',reading_order:1}]});
  assert.throws(()=>readPages(two),refused);
  two.documents[0].pages[1].status='completed';
  assert.equal(readPages(two),'[Page 1]\nFee ₹500\n[Page 2]\nEMI ₹900');
});
