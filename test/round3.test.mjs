// Regression tests for the third review of 25 December 2026. AI and OCR replies are simulated.
import test from 'node:test';
import assert from 'node:assert/strict';
import { examples, localCheck, splitPitch, questions, reviewQuestions, speechLanguages } from '../public/core.mjs';
import { sarvam, readPages, questionProblem } from '../sarvam.mjs';
import { sameTerms } from '../terms.mjs';

const supported={choice:'supported',probabilities:{supported:.97,contradicted:.01,missing:.01,review:.01}};
// Runs one promise and one proposed question through the real check.
async function shown(claim,question) {
  const app=sarvam('sample',async url=>Response.json(url.includes('chat')?{choices:[{message:{content:JSON.stringify({claims:[{claim,question}]})}}]}:
    {answers:{v0:supported,p0:{noul:.01},l0_0:{choice:'L1',probabilities:{L1:.95}}}}));
  return (await app.check({pitch:claim,terms:claim}))[0].question;
}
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
test('T02 T03 T04 reported: changed amounts, signs, periods and counts are replaced',async()=>{
  for(const [claim,question] of [['Your processing fee is ₹5k','Is my processing fee ₹5?'],['Your processing fee is ₹5','Is the processing fee ₹5k?'],['Cover is ₹5L','Is the cover ₹5?'],
    ['The annual return is −2%','Is the annual return 2%?'],['The annual return is 2%','Is the annual return -2%?'],
    ['The premium is ₹1,000 per month','Is the premium ₹1,000 every fortnight?'],['The plan is free for one year','Is the plan free for zero years?']])
    assert.equal(await shown(claim,question),questions.review,question);
});
test('T02 T03 T04 equivalent questions are kept',async()=>{
  for(const [claim,question] of [['Your processing fee is ₹5k','Is my processing fee ₹5,000?'],['Cover is ₹5L','Is the cover ₹5 lakh?'],['The annual return is −2%','Is the annual return -2%?'],['The annual return is 2%','Is the annual return +2%?'],
    ['The premium is ₹1,000 per month','Is the monthly premium ₹1,000?'],['The plan is free for one year','Is the plan free for 12 months?'],['There is no fee','Is the fee zero?'],['Insurance is included','Is insurance included?']])
    assert.equal(await shown(claim,question),question);
});
// Each pair is "promise|question".
test('T02 T03 T04 equal amounts written differently match',()=>{
  for(const pair of [
  '₹5k|₹5,000',
  '₹5K|₹5k',
  '₹5L|₹5 lakh',
  '₹5 L|₹5,00,000',
  '₹2.5 lakh|₹2,50,000',
  '₹1 crore|₹1,00,00,000',
  '₹1 crore|₹1cr',
  'Rs. 5000|₹5,000',
  '5000 rupees|₹5000',
  'INR 500|₹500',
  '-2%|−2%',
  '−2%|minus 2%',
  '2%|+2%',
  '-₹500|₹-500',
  '−₹500|-₹500',
  'Premium is ₹1,000 per month|Is the monthly premium ₹1,000',
  '₹1,000 per month|₹1,000 monthly',
  '₹1,000 a month|₹1,000/month',
  '₹500 weekly|₹500 every seven days',
  '₹500 weekly|₹500 every 7 days',
  '₹500 quarterly|₹500 every three months',
  '₹500 fortnightly|₹500 every 14 days',
  'free for one year|free for 12 months',
  'free for one year|free for a year',
  'free for 1 year|free for one year',
  'lock-in is 30 days|30-day lock-in',
  '12 months|one year',
  '7.25% per year|7.25% annual rate',
  '7.25% p.a.|7.25% per annum',
  '7.25% सालाना|7.25% वार्षिक',
  'eight thousand eight hundred and eighty five rupees|₹8,885',
  'eight thousand eight hundred rupees|₹8,800',
  'two and a half lakh rupees|₹2.5 lakh',
  '₹2 लाख|₹2,00,000',
  'कवर २ लाख रुपये|₹2 lakh',
  '₹2 லட்சம்|₹2 லட்சத்தில்',
  '₹2 லட்சம்|₹2,00,000',
  '₹2 lakh crore|₹2 lakh crore',
  'हर महीने ₹500|₹500 प्रति माह',
  '₹500 प्रति माह|मासिक ₹500',
  'return is between 10-12%|return 10-12%',
  'Cover is up to ₹5 lakh|cover up to ₹5 lakh',
  'The minimum deposit is ₹10,000|Is ₹10,000 the minimum deposit',
  'Fee is ₹500|Is the ₹500 fee refundable',
  'You have 30 days to cancel|What if I cancel after 30 days',
  'Interest is 14%|How is interest charged',
  'You get four lounge visits every quarter|Are the four visits every quarter free',
  'एक साल मुफ्त|12 महीने मुफ्त',
  'The first-year charge is zero|Is the first-year charge really zero',
  'Is this the one|no numbers here',
  'Your deposit is insured up to ₹5,00,000|Is it insured up to ₹5 lakh',
  'EMI - ₹8,885|EMI is ₹8,885',
  '₹500|₹500.00',
  '1.5 lakh rupees|₹1,50,000',
  '₹5 lakh 20 thousand|₹5,20,000']) { const [claim,question]=pair.split('|'); assert.equal(sameTerms(question,claim),true,pair); }
});
test('T02 T03 T04 different amounts never match',()=>{
  for(const pair of [
  '₹5k|₹5',
  '₹5|₹5k',
  '₹5L|₹5',
  '₹5|₹5L',
  '₹5m|₹5',
  '₹5m|₹5 million',
  '5L|5 lakh',
  '₹2.5 lakh|₹2.5',
  '₹1 crore|₹1 lakh',
  '-2%|2%',
  '2%|-2%',
  '−2%|2%',
  '-2%|+2%',
  '-₹500|₹500',
  '₹500|₹-500',
  '-3.5%|3.5%',
  'minus 2%|2%',
  'loss of 2%|gain of 2%',
  'return is − 2%|return is 2%',
  '₹1,000 per month|₹1,000 every fortnight',
  '₹1,000 per month|₹1,000 fortnightly',
  '₹1,000 per month|₹1,000 per year',
  '₹1,000 per month|₹1,000',
  '₹500 weekly|₹500 monthly',
  '₹500 every two months|₹500 every three months',
  'one year|zero years',
  'two months|three months',
  '12 months|12 years',
  'one year|one month',
  'free for one year|free for two years',
  '30 days|30',
  '30 days|30 weeks',
  '12%|₹12',
  '12%|12',
  '₹500|$500',
  '₹500|500',
  '₹500|500 dollars',
  '₹2 lakh|₹2',
  '₹2 lakh|₹2 crore',
  '₹2 lakh crore|₹2 lakh',
  'Annual fee is ₹500|annual fee ₹500 per customer',
  '3.5% a month|3.5% annually',
  '₹500 per month for 1 year|₹500 per year for 1 month',
  'fee ₹500, EMI ₹900|fee ₹900, EMI ₹500',
  '₹8,885|₹8.885',
  '₹8,885|₹8',
  '₹8,885|₹8,888',
  'eight thousand eight hundred rupees|eight thousand rupees',
  'up to ₹5 lakh|₹5 lakh',
  '₹5 lakh|up to ₹5 lakh',
  'up to ₹5 lakh|at least ₹5 lakh',
  'Interest is 14%|annual interest rate',
  'हर महीने ₹500|हर साल ₹500',
  'एक साल मुफ्त|शून्य साल मुफ्त',
  'ஒரு வருடம் இலவசம்|இரண்டு வருடம் இலவசம்',
  '₹2 लाख|₹2',
  '₹2 లక్షలు|₹2 కోట్లు',
  '10-12%|12%-10%',
  '5x cover|5 cover',
  '50 bps|50%',
  'first year free|second year free',
  '₹500 per transaction|₹500 per month',
  'rate 3.5%|rate 35%']) { const [claim,question]=pair.split('|'); assert.equal(sameTerms(question,claim),false,pair); }
});
test('T04 an unknown written number in an Indian language must be in the promise',()=>{
  for(const [claim,question] of [['চার বছর বিনামূল্যে','পাঁচ বছর বিনামূল্যে?'],['ಮೂರು ತಿಂಗಳು ಉಚಿತ','ಆರು ತಿಂಗಳು ಉಚಿತವೇ?'],['तेरह महीने मुफ्त','चौदह महीने मुफ्त?'],['બે લાખ કવર','ત્રણ લાખ કવર?']])
    assert.equal(sameTerms(question,claim),false,question);
  for(const [claim,question] of [['চার বছর বিনামূল্যে','চার বছর কি বিনামূল্যে?'],['तेरह महीने मुफ्त','क्या तेरह महीने मुफ्त हैं?'],['५ साल मुफ्त','क्या 5 साल मुफ्त हैं?']])
    assert.equal(sameTerms(question,claim),true,question);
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
test('T07 a question needs words',async()=>{
  for(const question of ['?','???','...','!!!','   ','','₹','....?',null,undefined,5,'₹₹ ₹₹?','a b c?','fee?'])
    assert.equal(await shown('The fee is ₹500',question),questions.review,JSON.stringify(question));
  assert.equal(await shown('बीमा मुफ्त मिलेगा','???'),reviewQuestions['hi-IN']);
  for(const [claim,question] of [['The fee is ₹500','Is it refundable?'],['बीमा मुफ्त मिलेगा','क्या बीमा मुफ्त है?'],['காப்பீடு இலவசம்','காப்பீடு உண்மையில் இலவசமா?'],['బీమా ఉచితం','బీమా నిజంగా ఉచితమా?'],['বীমা বিনামূল্যে','বীমা কি বিনামূল্যে?'],
    ['ವಿಮೆ ಉಚಿತ','ವಿಮೆ ನಿಜವಾಗಿ ಉಚಿತವೇ?'],['ഇൻഷുറൻസ് സൗജന്യം','ഇൻഷുറൻസ് ശരിക്കും സൗജന്യമാണോ?'],['વીમો મફત છે','શું વીમો મફત છે?'],['ਬੀਮਾ ਮੁਫ਼ਤ ਹੈ','ਕੀ ਬੀਮਾ ਮੁਫ਼ਤ ਹੈ?'],['ବୀମା ମାଗଣା','ବୀମା ସତରେ ମାଗଣା କି?']])
    assert.equal(await shown(claim,question),question);
  for(const id of speechLanguages.slice(1)) assert.equal(questionProblem(reviewQuestions[id],'x '+reviewQuestions[id]),'',id);
});
