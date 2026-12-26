// Regression tests for the candidate review of 25 December 2026. Numbers match that report.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as core from '../public/core.mjs';
import { sarvam, decide, readPages } from '../sarvam.mjs';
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
  assert.equal(core.lengthProblem('a'.repeat(5000),'b'.repeat(18000)),'');
  assert.match(core.lengthProblem('a'.repeat(5033),'b'),/33 characters over/);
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
  const {client}=model([{claim}],{answer:verdict('supported',.8)});
  const [row]=await client.check({pitch:claim+'।',terms:'x'});
  assert.equal(row.verdict,'review');
  assert.match(core.agentQuestion(row,core.languageOf(row.claim,claim)),/\p{Script=Devanagari}/u);
  assert.equal(core.languageOf('EMI ₹8,885','कैशलेस इलाज मिलेगा। EMI ₹8,885'),'hi-IN');
  assert.equal(core.languageOf('No fee','No fee. Free insurance and cashless care. बीमा'),'en-IN');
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
