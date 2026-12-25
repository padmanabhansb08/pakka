// Random promises and questions that test whether each value stays with its own subject,
// period, condition and customer group. The generator knows the right answer from how it
// built the sentence. It does not use the app's word lists.
// Usage: node association-check.mjs [rounds] [seed]
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { sameTerms } from './terms.mjs';

function random(seed) {
  const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/2**32*n);};
  return {rnd,pick:a=>a[rnd(a.length)]};
}
const total=stat=>{const t={wrongAccepted:0,wrongTried:0,rightRefused:0,rightTried:0,stat};
  for(const s of Object.values(stat)) if(s.want){t.rightRefused+=s.bad;t.rightTried+=s.n;}else{t.wrongAccepted+=s.bad;t.wrongTried+=s.n;}
  return t;};

// Two to four subjects with different or equal amounts, in English, Hindi, Tamil, Telugu and mixed text.
export function subjects(N,seed=4) {
const {rnd,pick}=random(seed);
// id: [type, zero allowed, English names, Hindi names, Tamil names, Telugu names]
const SUB={processing:['m',1,['processing fee','processing charge','processing charges'],['प्रोसेसिंग फीस','प्रोसेसिंग शुल्क'],['செயலாக்கக் கட்டணம்'],['ప్రాసెసింగ్ ఫీజు']],late:['m',1,['late fee','late payment fee','late payment charge'],['लेट फीस','विलंब शुल्क'],['தாமதக் கட்டணம்'],['లేట్ ఫీజు','ఆలస్య రుసుము']],
annual:['m',1,['annual fee','yearly fee'],['वार्षिक शुल्क','सालाना फीस'],['ஆண்டுக் கட்டணம்'],['వార్షిక ఫీజు']],joining:['m',1,['joining fee','joining charge'],['जॉइनिंग फीस'],['சேர்க்கைக் கட்டணம்'],['జాయినింగ్ ఫీజు']],docs:['m',1,['documentation fee','documentation charge'],['दस्तावेज़ शुल्क'],['ஆவணக் கட்டணம்'],['డాక్యుమెంటేషన్ ఛార్జీ']],
foreclosure:['m',1,['foreclosure charge','foreclosure fee'],['फोरक्लोजर शुल्क'],null,null],prepay:['m',1,['prepayment penalty','prepayment charge'],['प्रीपेमेंट पेनल्टी'],null,null],premium:['m',0,['insurance premium','premium'],['बीमा प्रीमियम','प्रीमियम'],['காப்பீட்டு பிரீமியம்','பிரீமியம்'],['బీమా ప్రీమియం','ప్రీమియం']],
cover:['m',0,['insurance coverage','insurance cover','coverage'],['बीमा कवर','कवर'],['காப்பீட்டு கவரேஜ்'],['బీమా కవరేజ్']],principal:['m',0,['principal amount','principal'],['मूलधन'],['அசல்'],['అసలు']],loan:['m',0,['loan amount'],['लोन राशि','ऋण राशि'],['கடன் தொகை'],['రుణ మొత్తం']],emi:['m',0,['EMI','monthly instalment'],['ईएमआई','मासिक किस्त'],['மாதத் தவணை'],['ఈఎంఐ']],
interest:['p',1,['interest rate','rate of interest','interest'],['ब्याज दर','ब्याज'],['வட்டி விகிதம்','வட்டி'],['వడ్డీ రేటు','వడ్డీ']],penalty:['p',0,['penalty rate'],['पेनल्टी दर'],['அபராத விகிதம்'],['పెనాల్టీ రేటు']],deposit:['m',0,['deposit amount','deposit'],['जमा राशि'],['வைப்புத் தொகை'],['డిపాజిట్ మొత్తం']],maturity:['m',0,['maturity amount'],['परिपक्वता राशि'],['முதிர்வுத் தொகை'],['మెచ్యూరిటీ మొత్తం']],
cashback:['m',0,['cashback'],['कैशबैक'],['கேஷ்பேக்'],['క్యాష్‌బ్యాక్']],tax:['m',0,['tax','GST'],['टैक्स','जीएसटी'],['வரி'],['పన్ను']],refund:['m',0,['refund','refund amount'],['रिफंड'],null,['రీఫండ్']],deductible:['m',0,['deductible'],['डिडक्टिबल'],null,null],returns:['n',0,['annual return'],null,null,null],
locker:['m',1,['locker rental fee'],null,null,null],inspection:['m',1,['inspection charge'],null,null,null]};
const L={en:2,hi:3,ta:4,te:5}; const ids=Object.keys(SUB);
const ind=n=>n.toLocaleString('en-IN'); const money=(n,lang)=>{const f=['₹'+ind(n),'₹'+n,'Rs. '+ind(n),'₹'+n.toLocaleString('en-US')];if(lang==='en'){f.push(n+' rupees','INR '+n);if(n>=1e5&&n%1000===0)f.push('₹'+n/1e5+' lakh','₹'+n/1e5+'L');else if(n%1000===0)f.push('₹'+n/1000+'k');}if(lang==='hi')f.push(n+' रुपये');if(lang==='ta')f.push(n+' ரூபாய்');if(lang==='te')f.push(n+' రూపాయలు');return pick(f);};
const val=t=>t==='m'?{t,n:pick([pick([100,150,250,499,500,750,999,1100,1500]),(rnd(40)+2)*1000,(rnd(20)+1)*1e5])}:t==='p'?{t,n:rnd(35)+1+(rnd(2)?.5:0)}:{t,n:(rnd(2)?-1:1)*(rnd(20)+1)};
const show=(v,l)=>v.t==='m'?money(v.n,l):v.n<0?pick(['-','−','minus '])+(-v.n)+'%':v.n+'%';
const same=(a,b)=>(a.n===0&&b.n===0)||a.t===b.t&&a.n===b.n;
const claimFact={en:(s,v,first)=>v.n===0?pick(first?['There is no '+s,'No '+s,'Zero '+s,'The '+s+' is zero','The '+s+' is waived']:['there is no '+s,'no '+s,'the '+s+' is zero','the '+s+' is nil']):pick([(first?'The ':'the ')+s+' is '+show(v,'en'),(first?'The ':'the ')+s+' will be '+show(v,'en'),(first?'Your ':'your ')+s+' is '+show(v,'en'),(first?'A ':'a ')+s+' of '+show(v,'en'),show(v,'en')+' '+s]),
 hi:(s,v)=>v.n===0?pick(['कोई '+s+' नहीं है',s+' शून्य है',s+' नहीं लगेगा']):pick([s+' '+show(v,'hi')+' है',s+' '+show(v,'hi')+' होगी']),ta:(s,v)=>v.n===0?pick([s+' இல்லை',s+' கிடையாது',s+' பூஜ்ஜியம்']):pick([s+' '+show(v,'ta'),s+' '+show(v,'ta')+' ஆகும்']),te:(s,v)=>v.n===0?pick([s+' లేదు',s+' సున్నా']):pick([s+' '+show(v,'te'),s+' '+show(v,'te')+' ఉంటుంది'])};
const ask={en:(s,v)=>v.n===0?pick(['Is the '+s+' zero?','Is the '+s+' '+(v.t==='m'?'₹0':'0%')+'?','Is there no '+s+'?','Is the '+s+' waived?']):pick(['Is the '+s+' '+show(v,'en')+'?','Is my '+s+' really '+show(v,'en')+'?','Will the '+s+' be '+show(v,'en')+'?','Do I pay '+show(v,'en')+' as '+s+'?']),
 hi:(s,v)=>v.n===0?pick(['क्या '+s+' शून्य है?','क्या कोई '+s+' नहीं है?']):pick(['क्या '+s+' '+show(v,'hi')+' है?','क्या मेरी '+s+' '+show(v,'hi')+' होगी?']),ta:(s,v)=>v.n===0?pick([s+' பூஜ்ஜியமா?',s+' இல்லையா?']):pick([s+' '+show(v,'ta')+' ஆகுமா?',s+' '+show(v,'ta')+' தானா?']),te:(s,v)=>v.n===0?pick([s+' సున్నా?',s+' లేదా?']):pick([s+' '+show(v,'te')+' ఉంటుందా?'])};
const AND={en:[' and ',', ',', and ',' and ','; '],hi:[' और ',', '],ta:[' மற்றும் ',', '],te:[' మరియు ',', ']};
const stat={}; const note=(k,c,q)=>{const s=stat[k]??={n:0,bad:0,want:/refused/.test(k),eg:[]};s.n++;return ()=>{s.bad++;if(s.eg.length<3)s.eg.push(c+' | '+q);};};
for(let i=0;i<N;i++){
 let lang=pick(['en','en','en','hi','ta','te']); const mixed=lang==='hi'&&rnd(4)===0, col=mixed?2:L[lang];
 const usable=ids.filter(x=>SUB[x][L[lang]]&&!(mixed&&['returns','locker','inspection'].includes(x))); const chosen=[];while(chosen.length<1+rnd(3)+1){const x=pick(usable);if(!chosen.includes(x))chosen.push(x);}
 // Principal and loan amount, or two kinds of fee with one name, never appear together by accident.
 const facts=chosen.map(id=>({id,v:SUB[id][1]&&rnd(4)===0?{t:SUB[id][0],n:0}:val(SUB[id][0])})); if(rnd(5)===0&&facts[0].v.t===facts[1].v.t&&facts[0].v.n)facts[1].v={...facts[0].v};
 const name=id=>pick(SUB[id][col]); const text=facts.map((f,j)=>claimFact[lang](name(f.id),f.v,j===0)).reduce((a,b)=>a+pick(AND[lang])+b)+(lang==='hi'?'।':'.');
 const tag=mixed?'mixed':lang; const f=pick(facts);
 { const q=ask[lang](name(f.id),f.v),bad=note(tag+' correct pairing refused',text,q); if(!sameTerms(q,text))bad(); }
 { const [a,b]=[facts[0],facts[1]]; if(lang==='en'&&a.v.n&&b.v.n){const q='Are the '+name(b.id)+' '+show(b.v,'en')+' and '+name(a.id)+' '+show(a.v,'en')+'?',bad=note('en reordered pair refused',text,q);if(!sameTerms(q,text))bad();
   if(!same(a.v,b.v)&&a.v.t===b.v.t){const q2='Are the '+name(b.id)+' '+show(a.v,'en')+' and '+name(a.id)+' '+show(b.v,'en')+'?',bad2=note('en swapped pair accepted',text,q2);if(sameTerms(q2,text))bad2();}}}
 { const o=pick(facts.filter(x=>x!==f&&!same(x.v,f.v)));if(o){const q=ask[lang](name(f.id),o.v),bad=note(tag+' value of another subject accepted',text,q);if(sameTerms(q,text))bad();} }
 { const x=pick(usable.filter(y=>!chosen.includes(y)&&!(y==='loan'&&chosen.includes('principal')))),o=pick(facts);const q=ask[lang](name(x),o.v),bad=note(tag+' unmentioned subject accepted',text,q);if(sameTerms(q,text))bad(); }
 { if(f.v.n){const q=ask[lang](name(f.id),{t:f.v.t,n:0}),bad=note(tag+' false zero accepted',text,q);if(sameTerms(q,text))bad();const w=val(f.v.t);if(!same(w,f.v)){const q3=ask[lang](name(f.id),w),b3=note(tag+' changed value accepted',text,q3);if(sameTerms(q3,text))b3();}} }
}
return total(stat);
}

// Free benefits, phases, periods, conditions, customer groups, signs and negation.
export function contexts(N,seed=9) {
const {rnd,pick}=random(seed);
const m=n=>pick(['₹'+n.toLocaleString('en-IN'),'₹'+n,'Rs. '+n]); const amt=()=>pick([99,250,499,999,1500,5000,8885,10500,25000]); const two=()=>{const a=amt();let b;do b=amt();while(b===a);return [a,b];};
const fees=['processing fee','late fee','joining fee','annual fee','documentation charge','EMI','loan amount']; const things=['insurance','accident cover','credit card','roadside assistance','home delivery','mobile phone'];
const stat={}; const t=(k,want,c,q)=>{const s=stat[k]??={n:0,bad:0,want,eg:[]};s.n++;if(sameTerms(q,c)!==want){s.bad++;if(s.eg.length<3)s.eg.push(c+' | '+q);}};
for(let i=0;i<N;i++){
 {const x=pick(things),f=pick(fees),a=m(amt());const c=pick(['The '+f+' is '+a+' and '+x+' is free','Free '+x+' with a '+f+' of '+a,'You get free '+x+' and the '+f+' is '+a,x[0].toUpperCase()+x.slice(1)+' is free, but the '+f+' is '+a]);
  t('free: value kept',true,c,'Is the '+f+' '+a+'?');t('free: benefit kept',true,c,'Is the '+x+' free?');t('free: moved to a fee',false,c,pick(['Is the '+f+' ₹0?','Is the '+f+' zero?','Is the '+f+' free?','Is there no '+f+'?','Is the '+f+' waived?']));
  if(x==='insurance'){t('free: premium zero',true,c,pick(['Is the insurance premium zero?','Is the insurance premium ₹0?']));t('free: cover zero',false,c,'Is the insurance coverage ₹0?');}
  const o=pick(fees.filter(y=>y!==f));t('free: moved to an unmentioned subject',false,c,'Is the '+o+' zero?');t('free: benefit priced',false,c,'Is the '+x+' '+a+'?');}
 {const [a,b]=two(),n=pick(['three','six','two',3,6,12]),s=pick(['EMI','premium','annual fee','interest rate']),p=s==='interest rate',va=p?'8%':m(a),vb=p?'11%':m(b);const c='The '+s+' is '+va+' for the first '+n+' months and '+vb+' '+pick(['thereafter','after that','afterwards']);
  t('phase: first period',true,c,'Is the '+s+' '+va+' for the first '+n+' months?');t('phase: later period',true,c,pick(['Is the '+s+' '+vb+' after the first '+n+' months?','Is the '+s+' '+vb+' thereafter?']));
  t('phase: swapped',false,c,pick(['Is the '+s+' '+va+' after the first '+n+' months?','Is the '+s+' '+vb+' for the first '+n+' months?','Is the '+s+' '+va+' thereafter?']));t('phase: made permanent',false,c,pick(['Is the '+s+' '+va+' for the entire loan period?','Is the '+s+' always '+va+'?','Is the '+s+' '+va+' for life?']));t('phase: dropped',false,c,'Is the '+s+' '+va+'?');}
 {const [a,b]=two(),s=pick(['premium','fee','rent']);const c='The '+s+' is '+m(a)+' '+pick(['monthly','per month','a month'])+' or '+m(b)+' '+pick(['yearly','per year','annually']);
  t('period: kept',true,c,pick(['Is the monthly '+s+' '+m(a)+'?','Is the '+s+' '+m(b)+' per year?','Is the '+s+' '+m(a)+' every month?']));t('period: swapped',false,c,pick(['Is the monthly '+s+' '+m(b)+'?','Is the '+s+' '+m(a)+' per year?','Is the '+s+' '+m(b)+' every month?']));t('period: changed',false,c,'Is the '+s+' '+m(a)+' '+pick(['weekly','quarterly','every fortnight'])+'?');}
 {const f=pick(fees.slice(0,5)),z=rnd(2),a=m(amt()),[c1,c2]=pick([['you pay yearly','you pay online'],['you renew early','you refer a friend'],['you have a salary account','you open a deposit']]),w=pick([' if ',' provided ',' as long as ']),me=x=>x.replace('you','I');const c=(z?'There is no '+f:'The '+f+' is '+a)+w+c1;const head=z?'Is the '+f+' zero':'Is the '+f+' '+a;
  t('condition: kept',true,c,head+' if '+me(c1)+'?');t('condition: dropped',false,c,head+'?');t('condition: changed',false,c,head+' if '+me(c2)+'?');t('condition: added',false,z?'There is no '+f:'The '+f+' is '+a,head+' if '+me(c1)+'?');}
 {const f=pick(fees.slice(0,5)),a=m(amt()),[g,h]=pick([['women','men'],['new customers','existing customers'],['senior citizens','students'],['salaried customers','self-employed customers']]);const c='The '+f+' is '+a+' for '+g;
  t('group: kept',true,c,'Is the '+f+' '+a+' for '+g+'?');t('group: changed',false,c,'Is the '+f+' '+a+' for '+h+'?');t('group: widened',false,c,'Is the '+f+' '+a+' for '+pick(['everyone','all customers'])+'?');t('group: dropped',false,c,'Is the '+f+' '+a+'?');}
 {const r=rnd(12)+1,q=rnd(12)+1;const c='The annual return is '+pick(['-','−','minus '])+r+'% and the bonus is '+(r+q)+'%';t('sign: kept',true,c,'Is the annual return -'+r+'%?');t('sign: dropped',false,c,'Is the annual return '+r+'%?');t('sign: moved',false,c,'Is the bonus -'+r+'%?');}
 {const f=pick(fees.slice(0,5)),f2=pick(fees.slice(0,5).filter(x=>x!==f)),a=m(amt());const c=pick(['The '+f+' is not refundable','The '+f+' is not refundable and the '+f2+' is '+a,'The '+f+' will not increase']);t('negation is not zero',false,c,pick(['Is the '+f+' ₹0?','Is the '+f+' zero?','Is there no '+f+'?']));t('negation: insurance is not free',false,'Insurance is not free and the '+f+' is '+a,pick(['Is insurance free?','Is the insurance premium zero?']));}
 {const f=pick(fees.slice(0,5)),a=m(amt()),yes=rnd(2),c='The '+a+' '+f+' is '+(yes?'refundable':pick(['non-refundable','not refundable']));
  t('refund: reversed',false,c,yes?'Why is the '+a+' '+f+' '+pick(['non-refundable','not refundable'])+'?':pick(['When will the '+a+' '+f+' be refunded?','How do I get the '+a+' '+f+' refunded?','Where is the refundable '+a+' '+f+' written?']));
  t('refund: kept',true,c,yes?'When will the '+a+' '+f+' be refunded?':'Why is the '+a+' '+f+' '+pick(['not refundable','non-refundable'])+'?');}
 {const f=pick(fees.slice(0,5)),a=m(amt()),tax=pick(['GST','tax']),apart=rnd(2),A=()=>pick([a+' plus '+tax,a+' excluding '+tax,a+' + '+tax]),I=()=>pick([a+' including '+tax,a+' inclusive of '+tax]);const c='The '+f+' is '+(apart?A():I());
  t('tax: kept',true,c,pick(['Is the '+f+' ','Where is it written that the '+f+' is '])+(apart?A():I())+'?');t('tax: reversed',false,c,pick(['Is the '+f+' ','Where is it written that the '+f+' is '])+(apart?I():A())+'?');
  t('tax: dropped',false,c,'Is the '+f+' '+a+'?');t('tax: added',false,'The '+f+' is '+a,'Is the '+f+' '+pick([A(),I()])+'?');}
 {const f=pick(['late fee','bounce charge','penalty']),a=m(amt()),[u,v]=pick([['missed payment','month'],['transaction','cheque'],['returned cheque','customer'],['late day','missed payment']]),e=()=>pick(['per ','for each ','for every ']);const c='The '+f+' is '+a+' '+e()+u;
  t('each: kept',true,c,'Is the '+f+' '+a+' '+e()+u+'?');t('each: made a total',false,c,pick(['Is the total '+f+' '+a+'?','Where is the total '+f+' of '+a+' stated?','Is '+a+' the '+f+' in total?']));t('each: dropped',false,c,'Is the '+f+' '+a+'?');t('each: changed',false,c,'Is the '+f+' '+a+' '+e()+v+'?');t('each: added',false,'The '+f+' is '+a,'Is the '+f+' '+a+' '+e()+u+'?');t('total: added',false,'The '+f+' is '+a,'Is the total '+f+' '+a+'?');}
 {const f=pick(fees),a=m(amt());const c='The '+f+' '+pick(['is not ',"isn't ",'will not be '])+a;t('denied value used',false,c,pick(['When do I pay the '+a+' '+f+'?','Is the '+f+' '+a+'?','Where is the '+a+' '+f+' written?']));t('denied value kept',true,c,'Is the '+f+' not '+a+'?');t('value denied by the question',false,'The '+f+' is '+a,'Is the '+f+' not '+a+'?');}
 {const [s,v]=pick([['annual return','−4%'],['annual return','7%'],['interest rate','9%'],['loan amount','₹5,00,000'],['maturity amount','₹2,00,000'],['cashback','₹200'],['processing fee','₹500'],['EMI','₹900']]);t('waiver invented',false,'The '+s+' is '+v,pick(['Is the '+s+' waived?','When was the '+s+' waived?','Is the '+s+' exempt?']));const f=pick(fees.slice(0,5));t('waiver kept',true,'The '+f+' is waived','Is the '+f+' waived?');t('waiver denied',false,'The '+f+' is not waived',pick(['Is the '+f+' zero?','When was the '+f+' waived?']));}
}
return total(stat);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const rounds=Number(process.argv[2]||1000), seed=Number(process.argv[3]||4);
  for(const [name,t] of [['Subjects and values',subjects(rounds,seed)],['Conditions around values',contexts(Math.ceil(rounds/4),seed+1)]]) {
    console.log('\n'+name);
    for(const [k,s] of Object.entries(t.stat).sort()) {console.log('  '+(s.want?'accept ':'refuse ')+k.replace(/ (refused|accepted)$/,'').padEnd(42)+s.bad+' wrong of '+s.n);s.eg.forEach(e=>console.log('      '+e));}
    console.log('  Incorrect associations accepted: '+t.wrongAccepted+' of '+t.wrongTried+'\n  Correct associations refused: '+t.rightRefused+' of '+t.rightTried);
    if(t.wrongAccepted||t.rightRefused) process.exitCode=1;
  }
}
