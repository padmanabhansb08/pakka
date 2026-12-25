import { splitPitch } from './public/core.mjs';
import { cases } from './cases.mjs';
import { sarvam } from './sarvam.mjs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

function normalize(s) {
  return s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'');
}
export function grade(id, findings) {
  const {pitch,terms,want}=cases[id];
  const pending=[...findings];
  const rows=splitPitch(pitch).map((claim,i)=>{
    const [verdict,line]=want[i];
    const index=pending.findIndex(x=>normalize(x.claim)===normalize(claim));
    const answer=index<0 ? null : pending.splice(index,1)[0];
    const pass=answer?.verdict===verdict && (answer.line||0)===line &&
      (!line || answer.quote===terms.split('\n')[line-1]);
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
  const service=sarvam(key);
  // One failure must not hide the other results, so every document is checked and reported.
  const graded=await Promise.all(Object.entries(cases).filter(([,c])=>!only||c.split===only).map(async ([id,c])=>{
    try {return {id,split:c.split,...grade(id,await service.check(c))};}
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
  graded.filter(g=>g.error).forEach(g=>console.log(g.id+' failed: '+g.error));
  console.log('Small synthetic set only. No estimate of real-world accuracy.');
  if (failed) process.exitCode=1;
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  evaluate(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1;});
