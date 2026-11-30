import test from "node:test";
import assert from "node:assert/strict";
import {tuneParameters} from "../lib/parameter-tuning.mjs";
const candidates=[{id:"base",parameters:{bonus:0}},{id:"better",parameters:{bonus:2}},{id:"unsafe",parameters:{bonus:5}}];
const factory=p=>({create:r=>({score:r.int(4)+p.bonus,cost:p.bonus}),done:()=>true,step:s=>s,metrics:s=>s});
const options={trainSeeds:[1,2,3,4],holdoutSeeds:[5,6,7],metric:"score",baselineId:"base",constraints:[{metric:"cost",max:3}]};
test("paired candidate search excludes constraint failures and evaluates winner on holdout",()=>{
 const a=tuneParameters(factory,candidates,options);assert.equal(a.selected,"better");assert.equal(a.delta,2);assert.equal(a.holdout.samples,3);
 assert.equal(a.training.find(x=>x.id==="unsafe").eligible,false);assert.deepEqual(a,tuneParameters(factory,candidates,options));
});
test("holdout failure is reported without switching to a different winner",()=>{
 const f=p=>({create:(r,seed)=>({score:p.bonus,cost:seed>4?p.bonus*2:0}),done:()=>true,step:s=>s,metrics:s=>s});
 const a=tuneParameters(f,candidates.slice(0,2),options);assert.equal(a.selected,"better");assert.equal(a.status,"holdout_failed");
});
test("reject seed leakage and enforce explicit trial cap",()=>{
 assert.throws(()=>tuneParameters(factory,candidates,{...options,holdoutSeeds:[4294967297]}));
 assert.throws(()=>tuneParameters(factory,candidates,{...options,maxTrials:5}));
});
test("failed or incomplete trials cannot be silently selected",()=>{
 const f=p=>({create:()=>({score:p.bonus}),done:s=>s.score===0,step:()=>{throw Error("failure")},metrics:s=>s});
 const a=tuneParameters(f,candidates,{...options,constraints:[]});assert.equal(a.selected,"base");assert.equal(a.training[1].counts.failed,4);
 const b=tuneParameters(f,candidates.slice(1),{...options,baselineId:null,constraints:[]});assert.equal(b.status,"no_eligible_candidate");
});
