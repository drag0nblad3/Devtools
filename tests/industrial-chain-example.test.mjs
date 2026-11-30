import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateIndustrialChain} from '../examples/industrial-chain.mjs';
test('industrial chain is deterministic, conserves stocks and cash, and maintenance avoids prolonged closures',()=>{
 const a=simulateIndustrialChain(),b=simulateIndustrialChain({maintenance:false}),c=simulateIndustrialChain({expansion:false});
 assert.deepEqual(a,simulateIndustrialChain());
 for(const r of [a,b,c]){assert.equal(r.summary.cashResidual,0);assert.ok(Object.values(r.summary.residuals).every(n=>n===0));assert.ok(r.timeline.every(t=>t.cash===540&&Object.values(t.residuals).every(n=>n===0)))}
 assert.equal(a.summary.completed,37);assert.equal(b.summary.completed,16);assert.equal(c.summary.completed,40);assert.equal(a.summary.expansions,1);assert.equal(a.summary.capitalPaid,18);assert.equal(a.summary.roadClosedTicks,0);assert.equal(b.summary.roadClosedTicks,116);
});
test('eight 400-tick seeded industrial runs reconcile all cash and stock every tick',()=>{
 for(let seed=1;seed<=8;seed++){const r=simulateIndustrialChain({ticks:400,seed,maintenance:seed%3!==0,expansion:seed%2===0});assert.equal(r.summary.cashResidual,0);assert.ok(r.timeline.every(t=>t.cash===540&&Object.values(t.residuals).every(n=>n===0)))}
});
