import test from "node:test";import assert from "node:assert/strict";
import {accumulateFlow} from "../lib/flow-accumulation.mjs";
import {fillDepressions} from "../lib/depression-fill.mjs";
test("branching flows, partial retention and disconnected sinks",()=>{
 const r=accumulateFlow({receiver:[2,2,3,-1,-1],input:[4,2,1,0,5],retention:[.25,0,.5,0,0]});
 assert.equal(r.status,"complete");assert.deepEqual(r.gross,[4,2,6,3,5]);assert.deepEqual(r.held,[1,0,3,3,5]);assert.equal(r.residual,0);
 assert.equal(accumulateFlow({receiver:[1,0,-1]}).status,"cycle");assert.equal(accumulateFlow({receiver:[-1,-1],maxNodes:1}).status,"budget")
});
test("flat escape forest composes without shared state or dependency",()=>{
 const elevation=[0,0,0,0,0,0,-2,-2,-2,0,0,-2,-3,-2,0,0,-2,-2,-2,0,0,0,0,0,0];
 const f=fillDepressions({width:5,height:5,elevation}),r=accumulateFlow({receiver:f.receiver});
 assert.equal(r.status,"complete");assert.equal(r.totalInput,25);assert.equal(r.totalHeld,25);
 for(let i=0;i<25;i++){let sum=0;for(let j=0;j<25;j++){let k=j;while(k>=0&&k!==i)k=f.receiver[k];if(k===i)sum++}assert.equal(r.gross[i],sum)}
});
