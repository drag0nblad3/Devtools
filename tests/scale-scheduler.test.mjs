import test from "node:test";
import assert from "node:assert/strict";
import {scaleScheduler} from "../examples/scale-scheduler.mjs";
test("1000-agent cadence and work fairness with deterministic replay",()=>{
 const a=scaleScheduler(),b=scaleScheduler();
 assert.deepEqual(a,b);assert.equal(a.activations,10000);assert.equal(a.naiveChecks,100000);assert.equal(a.peak,100);assert.equal(a.late,0);
 assert.equal(a.minDecisions,10);assert.equal(a.maxDecisions,10);assert.equal(a.minWork,40);assert.equal(a.maxWork,40);assert.equal(a.workUnits,40000);
});
test("uneven population cadence still fits peak bound",()=>{
 const a=scaleScheduler({count:997,ticks:31,cadence:7});
 assert.equal(a.late,0);assert.ok(a.peak<=143);assert.ok(a.maxDecisions-a.minDecisions<=1);assert.ok(a.maxWork-a.minWork<=4);
});
