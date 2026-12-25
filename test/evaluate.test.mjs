import test from 'node:test';
import assert from 'node:assert/strict';
import {examples,localCheck} from '../public/core.mjs';
import {grade} from '../evaluate.mjs';

test('evaluation checks all nine labels and line references, independently of order',()=>{
  const rows=Object.entries(examples).flatMap(([id,e])=>grade(id,localCheck(e.pitch,e.terms).reverse()).rows);
  assert.equal(rows.length,9);
  assert.equal(rows.filter(row=>row.pass).length,9);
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
