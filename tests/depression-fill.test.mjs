import test from "node:test";import assert from "node:assert/strict";
import {fillDepressions} from "../lib/depression-fill.mjs";import {Random} from "../lib/simulation.mjs";
test("depression fills to its spill elevation and gives acyclic flat escape paths",()=>{
 const elevation=[5,5,5,5,5,5,1,0,1,3,5,5,5,5,5],r=fillDepressions({width:5,height:3,elevation});
 assert.equal(r.status,"complete");assert.deepEqual(r.elevation.slice(6,9),[3,3,3]);assert.equal(r.volume,7);
 const seen=new Set();for(const i of r.order){const j=r.receiver[i];assert.ok(j<0||seen.has(j));assert.ok(j<0||r.elevation[j]<=r.elevation[i]);seen.add(i)}
 assert.equal(fillDepressions({width:5,height:3,elevation,maxVisits:2}).status,"budget")
});
test("minimax escape levels match independent relaxation oracle",()=>{
 const w=8,h=7,n=w*h,outlets=[0,n-1];
 for(let seed=0;seed<30;seed++){
  const rng=new Random(seed),elevation=Array.from({length:n},()=>rng.int(20)),r=fillDepressions({width:w,height:h,elevation,outlets}),best=Array(n).fill(Infinity);
  for(const i of outlets)best[i]=elevation[i];
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)if(!outlets.includes(i)){
   for(const j of [i%w?i-1:-1,i%w<w-1?i+1:-1,i>=w?i-w:-1,i+w<n?i+w:-1])if(j>=0)best[i]=Math.min(best[i],Math.max(elevation[i],best[j]))
  }
  assert.deepEqual(r.elevation,best);assert.deepEqual(r,fillDepressions({width:w,height:h,elevation,outlets:[...outlets].reverse()}))
 }
});
