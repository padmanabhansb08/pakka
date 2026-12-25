// Regression tests for the candidate review of 25 December 2026. Numbers match that report.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as core from '../public/core.mjs';
import { sarvam, decide, readPages } from '../sarvam.mjs';
import { sameTerms } from '../terms.mjs';
import { tableText } from '../tables.mjs';

const { examples, localCheck, splitPitch } = core;
const pick=(choice,p=.97)=>({choice,probabilities:{[choice]:p}});
const verdict=(choice,p=.97)=>({choice,probabilities:Object.fromEntries(['supported','contradicted','missing','review'].map(k=>[k,k===choice?p:(1-p)/3]))});
// Answers every verdict and line question the same way unless told otherwise.
function model(claims,{answer=verdict('supported'),lines=()=>pick('L1'),final}={}) {
  const sent=[];
  const client=sarvam('sample',async(url,init)=>{
    if(url.includes('chat')) return Response.json({choices:[{message:{content:JSON.stringify({claims})}}]});
    const {questions}=JSON.parse(init.body);
    sent.push(questions);
    return Response.json({answers:Object.fromEntries(Object.keys(questions).map(id=>[id,
      id[0]==='v'?answer:id[0]==='p'?{noul:.02}:id[0]==='f'?final:lines(id)]))});
  });
  return {client,sent};
}

test('01 long text is reported, never cut',async()=>{
  const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
  assert.doesNotMatch(html,/maxlength/i);
  assert.equal(core.lengthProblem('a'.repeat(1600),'b'.repeat(18000)),'');
  assert.match(core.lengthProblem('a'.repeat(1633),'b'),/33 characters over/);
  assert.match(core.lengthProblem('a','b'.repeat(18027)),/27 characters over/);
});
test('02 a line break does not separate a promise from its condition',async()=>{
  const whole='Your EMI is ₹8,885 only for the first three months.';
  for(const pitch of [whole,whole.replace(' only','\nonly'),whole.replace(' only','\r\n\r\nOnly'),whole.replace(' only','; only'),whole.replace(' only','\n(only'),
    'Your EMI is\n₹8,885 only for the first three months.','For the first three months\nYour EMI is ₹8,885']) {
    assert.equal(splitPitch(pitch).length,1,pitch);
    assert.deepEqual(localCheck(pitch,examples.loan.terms).map(r=>r.verdict),['review'],pitch);
    const {client,sent}=model([{claim:'Your EMI is ₹8,885',question:'Is it?'}]);
    const rows=await client.check({pitch,terms:'EMI ₹8,885'});
    assert.equal(rows.length,1,pitch);
    assert.match(rows[0].claim,/three months/);
    assert.match(sent[0].v0.instructions,/three months/);
    assert.doesNotMatch(sent[0].v0.instructions,/\\n/);
  }
  assert.deepEqual(splitPitch('No fee\nFree insurance\n- free gift\n2) Low EMI; free card'),['No fee','Free insurance','- free gift','2) Low EMI','free card']);
});
test('03 nested and multiple footnotes stay apart from the amount',()=>{
  for(const [cell,expected] of [['₹2,000<sup><b>1</b></sup>','₹2,000 [1]'],['₹2,000<sup>1</sup>','₹2,000 [1]'],['₹2,000<sup>1</sup><sup>2</sup>','₹2,000 [1] [2]'],
    ['₹2,000<sup>1, 2</sup>','₹2,000 [1] [2]'],['₹2,000<sup><i>1</i> <a href="#n">*</a></sup>','₹2,000 [1] [*]'],['₹2,000<sup><sup>1</sup></sup>','₹2,000 [1]'],
    ['₹2,000<sup>&#49;</sup>','₹2,000 [1]'],['₹2,000<sup>(a)</sup>','₹2,000 [a]'],['₹2,000<sup>1','₹2,000 [1]'],['5<sup>th</sup> month','5th month'],['₹2,000<sup></sup>','₹2,000']])
    assert.equal(tableText('<table><tr><td>Fee</td><td>'+cell+'</td></tr><tr><td>EMI</td><td>₹9<sup>3</sup></td></tr></table>'),'Fee | '+expected+'\nEMI | ₹9 [3]',cell);
});
test('04 conflicting line choices in a long document go to review with evidence',async()=>{
  const terms=Array.from({length:201},(_,i)=>i===0?'Processing fee ₹500':i===200?'Processing fee ₹700':'Clause '+(i+1)).join('\n');
  for(const final of [pick('none'),undefined]) {
    const {client}=model([{claim:'There is no fee',question:'Is there a fee?'}],{answer:verdict('missing'),lines:id=>pick(id.endsWith('_0')?'L1':'L201'),final});
    const [row]=await client.check({pitch:'There is no fee.',terms});
    assert.deepEqual([row.verdict,row.line,row.quote],['review',1,'Processing fee ₹500']);
  }
});
test('05 a suggested question cannot change the period, scale or amount',async()=>{
  const ask=async(claim,question)=>(await model([{claim,question}]).client.check({pitch:claim+'.',terms:'x'}))[0].question;
  for(const [claim,question] of [['Interest is 7.25% per year','Is the interest 7.25% per month?'],['Cover is ₹2 lakh','Is the cover ₹2 crore?'],['EMI is ₹8,885','Is the EMI ₹8?'],
    ['Pay ₹500 per month for 1 year','Do I pay ₹500 per year for 1 month?'],['Interest is 7.25% p.a','Is it 7.25% monthly?'],['Cover is ₹2 lakh','Is the cover ₹2 million?'],['Fee is ₹2','Is the fee 2%?'],
    ['ब्याज 7.25% सालाना है','क्या ब्याज 7.25% मासिक है?'],['कवर ₹2 लाख है','क्या कवर ₹2 करोड़ है?'],['காப்பீடு ₹2 லட்சம்','காப்பீடு ₹2 கோடியா?'],['బీమా ₹2 లక్షలు','బీమా ₹2 కోట్లా?']])
    assert.equal(await ask(claim,question),core.reviewQuestion(claim),question);
  for(const [claim,question] of [['Interest is 7.25% per year','Is the 7.25% annual rate fixed?'],['Cover is ₹2 lakh','Does the ₹2 lakh cover include surgery?'],['EMI is ₹8,885','Is the EMI Rs. 8885?'],
    ['There is no fee','Which charges apply?'],['कवर ₹2 लाख है','क्या ₹2 लाख का कवर पक्का है?']]) assert.equal(await ask(claim,question),question);
});
test('06 currency and rate abbreviations do not end a sentence',async()=>{
  for(const pitch of ['Your EMI is Rs. 8,885.','मासिक किस्त रु. 8,885 है।','தவணை ரூ. 8,885.','Interest is 12% p.a. for the first year.','Fee is approx. ₹500.'])
    assert.equal(splitPitch(pitch).length,1,pitch);
  assert.deepEqual(splitPitch('Pay in Rs. No fee. EMI is 900.'),['Pay in Rs','No fee','EMI is 900']);
  assert.deepEqual(localCheck('Your EMI is Rs. 8,885.',examples.loan.terms).map(r=>[r.claim,r.verdict]),[['Your EMI is Rs. 8,885','supported']]);
  assert.equal(localCheck('Your EMI is Rs. 7,000.',examples.loan.terms)[0].verdict,'contradicted');
  const {client}=model([{claim:'Your EMI is Rs. 8,885.',question:'Is it?'}]);
  assert.deepEqual((await client.check({pitch:'Your EMI is Rs. 8,885.',terms:'EMI ₹8,885'})).map(r=>r.claim),['Your EMI is Rs. 8,885']);
});
test('07 a verdict that is not text is invalid',async()=>{
  const row={line:1,text:'No fee'}, answer=verdict('supported');
  for(const choice of [['supported'],{toString:()=>'supported'},null,1])
    assert.equal(decide({claim:'There is no fee',row,question:'Why?'},{...answer,choice}).verdict,'review');
  const {client}=model([{claim:'There is no fee',question:'Any fee?'}],{answer:{...answer,choice:['supported']}});
  assert.equal((await client.check({pitch:'There is no fee.',terms:'No fee'}))[0].verdict,'review');
});
test('08 the review question uses the language of the pitch',async()=>{
  const claim='कैशलेस इलाज मिलेगा';
  const {client}=model([{claim,question:'कैशलेस इलाज कहाँ मिलेगा?'}],{answer:verdict('supported',.8)});
  const [row]=await client.check({pitch:claim+'।',terms:'x'});
  assert.equal(row.verdict,'review');
  assert.match(row.question,/^[\p{Script=Devanagari}\s,]+\?$/u);
  assert.equal(core.reviewQuestion('EMI ₹8,885','कैशलेस इलाज मिलेगा। EMI ₹8,885'),row.question);
  assert.equal(core.reviewQuestion('No fee','No fee. Free insurance and cashless care. बीमा'),core.questions.review);
  for(const id of core.speechLanguages.slice(1)) assert.notEqual(core.reviewQuestions[id],undefined,id);
});
test('10 a question that only repeats the promise is replaced',async()=>{
  for(const question of ['There is no fee.?','there is no fee?','There is no fee ?']) {
    const {client}=model([{claim:'There is no fee.',question}]);
    assert.equal((await client.check({pitch:'There is no fee.',terms:'No fee'}))[0].question,core.questions.review);
  }
});

// Second review (retest of 47c75b6).
const claimsOf=async(pitch,extracted)=>(await model(extracted.map(claim=>({claim,question:'Which charges apply?'}))).client.check({pitch,terms:'x'})).map(r=>r.claim);
test('R01 no word of a promise can be dropped',async()=>{
  for(const [pitch,claim] of [['No processing fee is charged.','processing fee is charged'],['Never pay a fee.','pay a fee'],['Insurance is free initially.','Insurance is free'],['Only employees qualify.','employees qualify'],
    ['Interest is 12%.','Interest is 12'],['கட்டணம் இல்லை.','கட்டணம்'],['बीमा मुफ्त नहीं।','बीमा मुफ्त'],['ఫీజు లేదు.','ఫీజు']])
    assert.deepEqual(await claimsOf(pitch,[claim]),splitPitch(pitch),pitch);
  // Joined promises may be split only when each part keeps its own meaning.
  assert.deepEqual(await claimsOf('No fee and EMI is ₹9.',['No fee','EMI is ₹9']),['No fee','EMI is ₹9']);
  assert.deepEqual(await claimsOf('No fee, no penalty, and insurance is free.',['No fee','no penalty','insurance is free']),['No fee','no penalty','insurance is free']);
  for(const [pitch,parts] of [['No processing fee and insurance charge.',['No processing fee','insurance charge']],['You will never pay a fee and get charged interest.',['You will never pay a fee','get charged interest']],
    ['There is no fee and insurance is free if you renew.',['There is no fee','insurance is free if you renew']],['कोई शुल्क और ब्याज नहीं है।',['कोई शुल्क','ब्याज नहीं है']]])
    assert.deepEqual(await claimsOf(pitch,parts),splitPitch(pitch),pitch);
  assert.deepEqual(await claimsOf('Insurance is free. Insurance is free initially.',['Insurance is free']),['Insurance is free','Insurance is free initially']);
  assert.deepEqual(await claimsOf('No fee. EMI is ₹9.',['No fee. EMI is ₹9']),['No fee','EMI is ₹9']);
});
test('R03 invalid or ambiguous line scores go to review',async()=>{
  for(const bad of [pick('L1',1.2),pick('L1','0.95'),pick('L1',.49),pick('L9'),{choice:'L1',probabilities:{L1:.5,none:.5}},{choice:'L1',probabilities:{L1:.65,none:.95}},{choice:'L1',probabilities:{L1:.95,none:-.1}},{choice:'L1',probabilities:{none:.9}},{choice:'L1'}]) {
    const {client}=model([{claim:'There is no fee',question:'Which charges apply?'}],{lines:()=>bad});
    assert.equal((await client.check({pitch:'There is no fee.',terms:'No fee'}))[0].verdict,'review',JSON.stringify(bad));
  }
});
test('R04 only completed pages are accepted',()=>{
  const scan=status=>({status:'completed',documents:[{page_count:1,pages:[{page_num:1,status,blocks:[{text:'Fee ₹500',reading_order:1}]}]}]});
  for(const status of ['partially_completed','cancelled','processing','queued','failed','',false]) assert.throws(()=>readPages(scan(status)),/unreadable/,String(status));
  assert.equal(readPages(scan('completed')),'[Page 1]\nFee ₹500');
});
test('R05 a question keeps the currency, scale and unit of each amount',()=>{
  for(const [claim,question] of [['Rate is 12%','Is the rate ₹12?'],['Rate is 12%','Is the rate 12?'],['Fee is ₹500','Is the fee $500?'],['Fee is ₹500','Is it 500 dollars?'],['Cover is ₹2 lakh','Is my cover ₹2?'],['Cover is ₹2 lakh crore','Is it ₹2 lakh?'],
    ['Lock-in is 30 days','Is it 30?'],['Lock-in is 30 days','Is it 30 months?'],['EMI is eight thousand eight hundred rupees','Is the EMI eight thousand rupees?'],['कवर ₹2 लाख है','क्या कवर ₹2 है?'],['शुल्क 500 रुपये है','क्या शुल्क 500 डॉलर है?'],['காப்பீடு ₹2 லட்சம்','காப்பீடு ₹2 தானா?']])
    assert.equal(sameTerms(question,claim),false,question);
  for(const [claim,question] of [['Fee is ₹500','Is the fee Rs. 500?'],['Fee is ₹500','Is it 500 rupees?'],['Fee is ₹2,000','Is the ₹2000 fee refundable?'],['Lock-in is 30 days','Is the 30-day lock-in fixed?'],['Interest is 7.25% per year','Is the 7.25% annual rate fixed?'],
    ['शुल्क ₹500 है','क्या 500 रुपये शुल्क पक्का है?'],['EMI is eight thousand eight hundred and eighty five rupees','Is eight thousand eight hundred eighty five rupees the final EMI?'],['கவர் ₹2 லட்சம்','₹2 லட்சத்தில் என்ன அடங்கும்?']])
    assert.equal(sameTerms(question,claim),true,question);
});
test('R06 separate lines in Indian scripts stay separate, wrapped ones stay whole',()=>{
  const lines=examples.tamil.pitch.replace(/\. /g,'\n');
  assert.deepEqual(localCheck(lines,examples.tamil.terms).map(r=>r.verdict),['contradicted','supported','missing']);
  assert.equal(localCheck(lines,examples.loan.terms).length,3);
  assert.deepEqual(splitPitch('कोई प्रोसेसिंग शुल्क नहीं है\nमासिक किस्त ₹8,885 है\nबीमा मुफ्त मिलेगा'),['कोई प्रोसेसिंग शुल्क नहीं है','मासिक किस्त ₹8,885 है','बीमा मुफ्त मिलेगा']);
  assert.deepEqual(splitPitch('ప్రాసెసింగ్ ఫీజు లేదు\nఈఎంఐ ₹4,500'),['ప్రాసెసింగ్ ఫీజు లేదు','ఈఎంఐ ₹4,500']);
  for(const wrapped of ['மாதத் தவணை ₹8,885\nமுதல் மூன்று மாதங்களுக்கு மட்டும்','मासिक किस्त ₹8,885 है\nसिर्फ पहले तीन महीने के लिए','मासिक किस्त ₹8,885 है\nकेवल तीन महीने के लिए है','बीमा मुफ्त\nनहीं है','बीमा मुफ्त है\nनहीं','கட்டணம்\nஇல்லை',
    'पहले तीन महीने के लिए\nमासिक किस्त ₹8,885 है','अगर आप रिन्यू करते हैं\nबीमा मुफ्त मिलेगा','मासिक किस्त\n₹8,885 है','किस्त ₹8,885\nप्रति माह है'])
    assert.equal(splitPitch(wrapped).length,1,wrapped);
});
test('R08 a suggested question must be in the language of the promise',async()=>{
  const ask=async(claim,question)=>(await model([{claim,question}]).client.check({pitch:claim+'।',terms:'x'}))[0].question;
  const hindi='कैशलेस इलाज मिलेगा';
  for(const question of ['Which hospitals are covered?','Which hospitals give इलाज for free?','எந்த மருத்துவமனை?','123?']) assert.equal(await ask(hindi,question),core.reviewQuestions['hi-IN'],question);
  for(const question of ['कौन से अस्पताल शामिल हैं?','क्या network hospital list मिलेगी?']) assert.equal(await ask(hindi,question),question);
  assert.equal(await ask('कोई processing fee नहीं है','क्या processing fee शून्य है?'),'क्या processing fee शून्य है?');
  assert.equal(await ask('Cashless care is included','कौन से अस्पताल शामिल हैं?'),core.questions.review);
});
