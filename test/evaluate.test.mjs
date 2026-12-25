import test from 'node:test';
import assert from 'node:assert/strict';
import {examples,localCheck} from '../public/core.mjs';
import {grade} from '../evaluate.mjs';
import {cases} from '../cases.mjs';
import {splitPitch,linesOf} from '../public/core.mjs';

test('evaluation checks all nine labels and line references, independently of order',()=>{
  const rows=Object.entries(examples).flatMap(([id,e])=>grade(id,localCheck(e.pitch,e.terms).reverse()).rows);
  assert.equal(rows.length,9);
  assert.equal(rows.filter(row=>row.pass).length,9);
});
test('every live case has one valid label per promise',()=>{
  for(const [id,{pitch,terms,want}] of Object.entries(cases)) {
    assert.equal(splitPitch(pitch).length,want.length,id);
    for(const [verdict,line] of want) assert.ok(verdict==='missing' ? line===0 : linesOf(terms).some(row=>row.line===line),id);
  }
});
test('evaluation catches extra, omitted and incorrectly cited findings',()=>{
  const {pitch,terms}=examples.loan;
  const rows=localCheck(pitch,terms);
  rows[0].line=3;
  rows[1].quote='wrong evidence';
  rows[2].claim='Not in pitch';
  const evaluated=grade('loan',rows);
  assert.equal(evaluated.extra,1);
  assert.equal(evaluated.rows.filter(row=>row.pass).length,0);
});
test('R02 evaluation gives no credit for altered amounts, units or evidence',()=>{
  const damaged=(id,change)=>{const c=cases[id];const rows=splitPitch(c.pitch).map((claim,i)=>({claim,verdict:c.want[i][0],line:c.want[i][1]||undefined,quote:c.want[i][1]?c.terms.split('\n')[c.want[i][1]-1]:''}));
    assert.ok(grade(id,structuredClone(rows)).rows.every(r=>r.pass),id);change(rows);const g=grade(id,rows);return g.extra>0||g.rows.some(r=>!r.pass);};
  assert.ok(damaged('creditCard',r=>r[2].claim=r[2].claim.replace('3.5','35')));
  assert.ok(damaged('loan',r=>r[1].claim=r[1].claim.replace('₹','$')));
  assert.ok(damaged('loan',r=>r[1].claim=r[1].claim.replace('8,885','8.885')));
  assert.ok(damaged('policy',r=>r[0].claim=r[0].claim.replace('%','')));
  assert.ok(damaged('loan',r=>r[2].quote='Insurance is included'));
  assert.ok(damaged('loan',r=>r[0].claim=undefined));
});
