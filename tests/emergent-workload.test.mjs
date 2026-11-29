import test from "node:test";
import assert from "node:assert/strict";
import {workload} from "../examples/emergent-workload.mjs";
test("300 independent agents replay exactly with bounded scheduling",()=>{
 const a=workload(),b=workload();
 assert.deepEqual(a,b);assert.equal(a.counts.decisions,3600);assert.ok(a.counts.maxPerTick<=40);
 assert.ok(a.counts.moves>0);assert.ok(a.counts.deposits>0);assert.ok(a.counts.reports>0);
 assert.ok(a.mass>0);assert.equal(a.counts.maxLate,0);
});
