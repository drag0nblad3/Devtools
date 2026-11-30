import test from "node:test";
import assert from "node:assert/strict";
import {compareFields,compareBroadphase} from "../examples/algorithm-comparison.mjs";
test("field density crossover compares identical conservative transport",()=>{
 const a=compareFields({side:64,sources:1,steps:6,repeats:1}),b=compareFields({side:64,sources:4096,steps:6,repeats:1});
 assert.ok(a.sparse.cellVisits<a.dense.cellVisits);assert.equal(b.sparse.cellVisits,b.dense.cellVisits);
 assert.equal(a.maxError,0);assert.equal(b.maxError,0);assert.equal(a.sparse.mass,1);assert.equal(b.dense.mass,4096);
});
test("persistent candidates match sweep across small and large motions",()=>{
 const a=compareBroadphase({count:100,ticks:8,updates:10,motion:.05,repeats:1}),b=compareBroadphase({count:100,ticks:8,updates:10,motion:8,repeats:1});
 assert.equal(a.sweep.hash,a.persistent.hash);assert.equal(b.sweep.hash,b.persistent.hash);
 assert.equal(a.persistent.reindexed,100);assert.ok(b.persistent.reindexed>a.persistent.reindexed);
});

test("scaled domain maintains exact pairs and reports workload identity",()=>{
 const r=compareBroadphase({count:1500,ticks:4,updates:100,domain:69,motion:.05,repeats:1});
 assert.equal(r.count,1500);assert.equal(r.domain,69);assert.equal(r.sweep.hash,r.persistent.hash);
 assert.equal(r.persistent.reindexed,1500);
 assert.ok(r.persistent.pairChecks<r.sweep.pairChecks);
 assert.throws(()=>compareBroadphase({domain:0}));
});
