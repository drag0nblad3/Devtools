import test from "node:test";import assert from "node:assert/strict";
import {semanticEcology} from "../examples/semantic-ecology.mjs";
import {GenerationCache} from "../lib/generation-pipeline.mjs";
test("composed ecological and semantic content with conserved resource assignments and scoped observations",()=>{
 const cache=new GenerationCache();
 for(let seed=0;seed<10;seed++){
  const a=semanticEcology.run(seed,{},{cache});assert.equal(a.status,"complete",JSON.stringify({stage:a.stage,reason:a.reason}));assert.deepEqual(a,semanticEcology.run(seed,{}));
  const c=a.content;assert.equal(c.environment.length,36);assert.equal(c.inhabitants.length,6);assert.equal(c.assignments.balances.reduce((n,x)=>n+x.balance,0),48);
  assert.ok(c.assignments.balances.filter(x=>x.owner.startsWith("individual-")).every(x=>x.balance===2));
  for(const p of c["private-observations"]){
   const expected=c.ties.filter(t=>t.from===p.id||t.to===p.id);assert.equal(p.observations.filter(o=>o.kind==="relationship").length,expected.length);
   assert.ok(p.observations.filter(o=>o.kind==="relationship").every(o=>expected.some(t=>t.from===o.other||t.to===o.other)));
   assert.equal(p.observations.filter(o=>o.kind==="allocation").reduce((n,x)=>n+x.quantity,0),2)
  }
  assert.deepEqual(c.objectives.tasks.map(t=>t.id),["prepare","verify","report"]);
 }
 assert.equal(cache.stats().entries,70)
});
