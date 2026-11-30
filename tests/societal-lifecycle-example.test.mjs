import test from 'node:test';
import assert from 'node:assert/strict';
import {runLifecycleExample} from '../examples/societal-lifecycle.mjs';
test('24-day comparative lifecycle stays reproducible and conserves goods and population',()=>{
 const reactive=runLifecycleExample(),neglect=runLifecycleExample({maintenance:false});
 assert.deepEqual(reactive,runLifecycleExample());
 for(const r of [reactive,neglect]){
  assert.equal(r.summary.foodResidual,0);assert.equal(r.summary.stoneResidual,0);
  assert.equal(r.summary.population,10+r.summary.births-r.summary.deaths);
  assert.equal(r.history.length,24);
  assert.ok(r.history.every(d=>d.food>=0&&d.stone>=0&&d.condition>=0&&d.condition<=1));
 }
 assert.equal(reactive.summary.population,20);assert.equal(neglect.summary.population,2);
 assert.equal(reactive.summary.shortageDays,0);assert.equal(neglect.summary.shortageDays,14);
 assert.equal(reactive.summary.closedDays,0);assert.equal(neglect.summary.closedDays,17);
});
