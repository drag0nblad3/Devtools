import {test} from "node:test";
import assert from "node:assert/strict";
import {comparePolicies} from "../lib/policy-compare.mjs";
const model=(bonus=0)=>({create:(rng)=>({value:rng.int(10)+bonus}),step:s=>s,done:()=>true,metrics:s=>({score:s.value})});
test("paired comparison removes shared seed variation",()=>{const r=comparePolicies(model(),model(2),[1,2,3,4],["score"]);assert.equal(r.pairedComplete,4);assert.equal(r.comparisons.score.meanDelta,2);assert.equal(r.comparisons.score.increased,4)});
test("missing metrics are counted not zero filled",()=>{const r=comparePolicies(model(),{...model(),metrics:()=>({})},[1,2],["score"]);assert.equal(r.comparisons.score.pairs,0);assert.equal(r.comparisons.score.missing,2);assert.equal(r.comparisons.score.meanDelta,null)});
test("failed and limited pairs excluded explicitly",()=>{const b={...model(),done:()=>false};const r=comparePolicies(model(),b,[1,2],["score"],{maxSteps:1});assert.equal(r.pairedComplete,0);assert.equal(r.bCounts.limit,2);assert.equal(r.excluded.length,2)});
