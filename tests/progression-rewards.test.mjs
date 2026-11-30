import test from "node:test";import assert from "node:assert/strict";
import {Progression} from "../lib/progression.mjs";import {RewardPool} from "../lib/reward-pool.mjs";import {Random} from "../lib/simulation.mjs";
test("prerequisite DAG, stale commands, checkpoint closure and cycle rejection",()=>{
 const defs=[{id:"b",requires:["a"],cost:3},{id:"a"}],a=new Progression(defs),b=new Progression(defs);
 assert.equal(a.unlock("b").status,"blocked");assert.deepEqual(a.available(),["a"]);a.unlock("a");assert.equal(a.unlock("b",0).status,"stale");assert.equal(a.unlock("b").cost,3);assert.ok(b.restore(a.checkpoint()));const bad={...a.checkpoint(),unlocked:["b"]};assert.equal(b.restore(bad),false);assert.deepEqual(a.checkpoint(),b.checkpoint());
 assert.throws(()=>new Progression([{id:"a",requires:["b"]},{id:"b",requires:["a"]}]),/cyclic/);
});
test("seeded reward bounds and eligibility without grants",()=>{
 const p=new RewardPool([{id:"a",weight:1,cost:2,maxCount:2},{id:"b",weight:5,cost:3},{id:"excluded",weight:99,cost:0}]);
 const opts={count:5,budget:7,eligible:["a","b"]};const a=p.draw(new Random(19),opts);
 assert.deepEqual(a,p.draw(new Random(19),opts));assert.equal(a.status,"exhausted");assert.equal(a.spent,7);assert.equal(a.selected.length,3);assert.equal(a.remaining,0);
});
