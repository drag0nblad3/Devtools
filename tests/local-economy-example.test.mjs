import test from "node:test";
import assert from "node:assert/strict";
import {simulateLocalEconomy} from "../examples/local-economy.mjs";
test("five-year household and firm scenarios are reproducible and conserve stocks and currency",()=>{
 const connected=simulateLocalEconomy(),separate=simulateLocalEconomy({connected:false}),retained=simulateLocalEconomy({dividends:false});
 assert.deepEqual(connected,simulateLocalEconomy());
 for(const r of [connected,separate,retained]){
  assert.equal(r.summary.cashResidual,0);assert.equal(r.summary.foodResidual,0);assert.equal(r.summary.grainResidual,0);
  assert.equal(r.timeline.length,260);
  assert.ok(r.timeline.every(t=>t.cash===1160&&t.coverage>=0&&t.coverage<=1&&t.food>=0&&t.grain>=0));
 }
 assert.equal(connected.summary.foodConsumed,5640);assert.equal(separate.summary.foodConsumed,5950);assert.equal(retained.summary.foodConsumed,442);
});
test("ten twenty-year local economy runs preserve accounting across seeds and policy choices",()=>{
 for(let seed=1;seed<=10;seed++){
  const r=simulateLocalEconomy({weeks:1040,seed,connected:seed%2===0,dividends:seed%3!==0});
  assert.equal(r.summary.cashResidual,0);assert.equal(r.summary.foodResidual,0);assert.equal(r.summary.grainResidual,0);
  assert.ok(r.timeline.every(t=>t.cash===1160&&t.coverage>=0&&t.coverage<=1));
 }
});
