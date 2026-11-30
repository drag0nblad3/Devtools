import {test} from 'node:test';
import assert from 'node:assert/strict';
import {simulateRegionalHistory} from '../examples/regional-history.mjs';
test('150-year regional simulation is deterministic and balances population, resources and currency',()=>{
 const a=simulateRegionalHistory(),b=simulateRegionalHistory({connected:false});
 assert.deepEqual(a,simulateRegionalHistory());
 for(const result of [a,b]){
  const s=result.summary;
  for(const key of ['foodResidual','woodResidual','populationResidual','cashResidual'])assert.equal(s[key],0);
  assert.equal(result.timeline.length,150);
  assert.ok(result.timeline.every(t=>t.towns.every(p=>p.population>=0&&p.cash>=0&&p.coverage>=0&&p.coverage<=1)));
 }
 assert.equal(a.summary.population,222);assert.equal(b.summary.population,219);
 assert.equal(a.summary.research,1);assert.equal(b.summary.research,3);
 assert.equal(a.summary.adoptions,3);assert.equal(b.summary.adoptions,3);
});
test('longer regional histories conserve stocks across seeded weather variations',()=>{
 for(const seed of [1,2,19,41,101])for(const connected of [true,false]){
  const r=simulateRegionalHistory({seed,years:250,connected});
  for(const key of ['foodResidual','woodResidual','populationResidual','cashResidual'])assert.equal(r.summary[key],0,seed+': '+key);
 }
});
