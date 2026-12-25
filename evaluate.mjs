import { splitPitch, reviewQuestion } from './public/core.mjs';
import { cases } from './cases.mjs';
import { sarvam, locate, questionProblem } from './sarvam.mjs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Only spacing and a final full stop may differ. Currency, decimals and signs must match.
function normalize(s) {
  return typeof s==='string' ? s.normalize('NFC').trim().replace(/[.!?।]+$/u,'').replace(/\s+/gu,' ') : '';
}
export function grade(id, findings) {
  const {pitch,terms,want}=cases[id];
  const pending=[...findings];
  const rows=splitPitch(pitch).map((claim,i)=>{
    const [verdict,line]=want[i];
    const index=pending.findIndex(x=>normalize(x?.claim)===normalize(claim));
    const answer=index<0 ? null : pending.splice(index,1)[0];
    const pass=answer?.verdict===verdict && (answer.line??0)===line &&
      answer.quote===(line ? terms.split('\n')[line-1] : '');
    const outcome=pass ? 'correct' : !answer ? 'omitted' : answer.verdict==='review' ? 'review' : 'WRONG';
    return {example:id, claim, expected:verdict, line, actual:answer?.verdict||'omitted', cited:answer?.line||0,
      probability:answer?.probability, outcome, pass};
  });
  return {rows,extra:pending.length};
}
async function evaluate(only) {
  if (only && !Object.values(cases).some(c=>c.split===only)) throw Error('Use "tuning", "held-out" or no argument.');
  try {process.loadEnvFile(new URL('./.env',import.meta.url));} catch(err){if(err.code!=='ENOENT')throw err;}
  const key=process.env.SARVAM_API_KEY?.trim();
  if(!key) throw Error('No key. Add SARVAM_API_KEY to .env before running the optional live evaluation. No requests sent.');
  // Keep what 105B proposed, to count what the checks had to correct or replace.
  const proposals=[];
  const service=sarvam(key,async(url,init)=>{
    const response=await fetch(url,init);
    if(url.endsWith('/chat/completions')) try {
      const {pitch}=JSON.parse(JSON.parse(init.body).messages[1].content);
      proposals.push(...JSON.parse((await response.clone().json()).choices[0].message.content).claims.map(c=>({...c,pitch})));
    } catch {proposals.push({unreadable:true});}
    return response;
  });
  // One failure must not hide the other results, so every document is checked and reported.
  const graded=await Promise.all(Object.entries(cases).filter(([,c])=>!only||c.split===only).map(async ([id,c])=>{
    const start=performance.now();
    try {const findings=await service.check(c);return {id,split:c.split,findings,ms:performance.now()-start,...grade(id,findings)};}
    catch(err){return {id,split:c.split,rows:[],extra:0,unchecked:c.want.length,error:err.message};}
  }));
  console.table(graded.flatMap(g=>g.rows).map(({example,claim,expected,line,actual,cited,probability,outcome})=>
    ({example,claim:claim.slice(0,40),expected,line,actual,cited,probability:probability?.toFixed(2),outcome})));
  let failed=false;
  for(const split of new Set(graded.map(g=>g.split))) {
    const group=graded.filter(g=>g.split===split), rows=group.flatMap(g=>g.rows);
    const n=o=>rows.filter(x=>x.outcome===o).length;
    const sum=k=>group.reduce((a,g)=>a+(g[k]||0),0);
    const total=rows.length+sum('unchecked');
    console.log(split+': '+n('correct')+'/'+total+' correct verdict and line, '+n('review')+' sent to review, '+n('WRONG')+
      ' wrong, '+n('omitted')+' omitted, '+sum('unchecked')+' not checked, '+sum('extra')+' extra findings.');
    if(n('WRONG')||n('omitted')||sum('unchecked')||sum('extra')) failed=true;
  }
  const all=graded.flatMap(g=>g.rows), done=graded.filter(g=>g.findings);
  const shown=done.flatMap(g=>g.findings.map(f=>({...f,...cases[g.id]})));
  const wrong=all.filter(r=>r.outcome==='WRONG'), read=proposals.filter(p=>!p.unreadable);
  const reasons={}, refused=[], fallbacks=shown.filter(f=>f.question===reviewQuestion(f.claim,f.pitch));
  for(const p of read) {const claim=locate(p.pitch,p.claim)||p.claim, why=questionProblem(p.question,claim,p.pitch);if(why) {reasons[why]=(reasons[why]||0)+1;refused.push({why,claim,question:p.question});}}
  const times=done.map(g=>g.ms).sort((a,b)=>a-b);
  console.log('\nLIVE API RESULTS');
  console.table({
    'Total claims':all.length+graded.reduce((n,g)=>n+(g.unchecked||0),0),
    'Correct verdicts':all.filter(r=>r.pass).length,
    'Incorrect verdicts':wrong.filter(r=>r.actual!==r.expected).length,
    'Needs review verdicts':all.filter(r=>r.outcome==='review').length,
    'Incorrect evidence citations':wrong.filter(r=>r.actual===r.expected).length,
    'Altered claims or quotes shown':shown.filter(f=>!f.pitch.includes(f.claim)||(f.quote&&f.quote!==f.terms.split('\n')[f.line-1])).length,
    'Invalid follow-up questions shown':shown.filter(f=>f.question!==reviewQuestion(f.claim,f.pitch)&&questionProblem(f.question,f.claim,f.pitch)).length,
    'Fallback questions shown':fallbacks.length,
    'Fallback percentage':Math.round(fallbacks.length/shown.length*100)+'%',
    'Average response time (ms)':Math.round(times.reduce((a,b)=>a+b,0)/times.length),
    'Slowest response (ms)':Math.round(times.at(-1)),
    'Model: claims proposed':read.length,
    'Model: claims with changed wording':read.filter(p=>!locate(p.pitch,p.claim)).length,
    'Model: unreadable replies':proposals.length-read.length
  });
  console.log('Proposed questions rejected, by reason: '+(JSON.stringify(reasons)));
  if(process.argv.includes('--questions')) {
    for(const f of shown) console.log(['shown',f.verdict,f.claim,f.question].join(' | '));
    for(const p of refused) console.log(['refused: '+p.why,p.claim,p.question].join(' | '));
  }
  graded.filter(g=>g.error).forEach(g=>console.log(g.id+' failed: '+g.error));
  console.log('Small synthetic set only. No estimate of real-world accuracy.');
  if (failed) process.exitCode=1;
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  evaluate(process.argv.slice(2).find(x=>x!=='--questions')).catch(e=>{console.error(e.message);process.exitCode=1;});
