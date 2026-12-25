import { examples, splitPitch } from './public/core.mjs';
import { sarvam } from './sarvam.mjs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Hand-labelled fixtures. Expected lines are counted from one in the supplied text.
export const expected = {
  loan:[['contradicted',2],['supported',3],['missing',0]],
  policy:[['contradicted',1],['contradicted',2],['supported',3]],
  tamil:[['contradicted',2],['supported',3],['missing',0]]
};
function normalize(s) {
  return s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'');
}
export function grade(id, findings) {
  const pending=[...findings];
  const rows=splitPitch(examples[id].pitch).map((claim,i)=>{
    const [verdict,line]=expected[id][i];
    const index=pending.findIndex(x=>normalize(x.claim)===normalize(claim));
    const answer=index<0 ? null : pending.splice(index,1)[0];
    const pass=answer?.verdict===verdict && (answer.line||0)===line &&
      (!line || answer.quote===examples[id].terms.split('\n')[line-1]);
    return {example:id, claim, expected:verdict, line, actual:answer?.verdict||'omitted', cited:answer?.line||0, pass};
  });
  return {rows,extra:pending.length};
}
async function evaluate() {
  try {process.loadEnvFile(new URL('./.env',import.meta.url));} catch(err){if(err.code!=='ENOENT')throw err;}
  const key=process.env.SARVAM_API_KEY?.trim();
  if(!key) throw Error('No key. Add SARVAM_API_KEY to .env before running the optional live evaluation. No requests sent.');
  const service=sarvam(key);
  let rows=[],extra=0;
  for(const id of Object.keys(expected)) {
    const result=grade(id,await service.check(examples[id]));
    rows.push(...result.rows);
    extra+=result.extra;
  }
  console.table(rows);
  const passed=rows.filter(x=>x.pass).length;
  console.log('Exact claim + label + citation matches: '+passed+'/'+rows.length+'. Extra findings: '+extra+'.');
  console.log('Small synthetic regression set only. No estimate of real-world accuracy.');
  if (passed!==rows.length || extra>0) process.exitCode=1;
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  evaluate().catch(e=>{console.error(e.message);process.exitCode=1;});
