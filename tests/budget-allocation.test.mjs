import test from "node:test";import assert from "node:assert/strict";import {allocateBudget} from "../lib/budget-allocation.mjs";
test("completion counts match exhaustive weighted oracle for every target",()=>{
 const domains=[{id:"a",min:0,max:4,step:2,weights:{"0":2,"2":3,"4":0}},{id:"b",min:1,max:4},{id:"c",min:0,max:2}];
 for(let target=0;target<=12;target++){
  let ways=0;for(const [a,w] of [[0,2],[2,3]])for(let b=1;b<=4;b++)for(let c=0;c<=2;c++)if(a+b+c===target)ways+=w;
  const result=allocateBudget({domains,target,seed:3});assert.equal(result.weight,String(ways));assert.equal(result.status,ways?"complete":"unsatisfiable");
  if(ways){assert.equal(result.allocation.reduce((s,x)=>s+x.value,0),target);assert.ok([0,2].includes(result.allocation[0].value))}
 }
});
test("exact seeded variation, large completion count, bounded failure",()=>{
 const domains=Array.from({length:20},(_,i)=>({id:String(i),min:0,max:9,weights:{"0":2}})),spec={domains,target:90,seed:8};
 const a=allocateBudget(spec);assert.equal(a.status,"complete");assert.deepEqual(a,allocateBudget(spec));assert.ok(BigInt(a.weight)>BigInt(Number.MAX_SAFE_INTEGER));assert.equal(a.allocation.reduce((s,x)=>s+x.value,0),90);assert.equal(allocateBudget({...spec,maxWork:1}).status,"budget");
 const values=new Set(Array.from({length:12},(_,seed)=>JSON.stringify(allocateBudget({...spec,seed}).allocation)));assert.ok(values.size>1)
});
