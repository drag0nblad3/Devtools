import test from "node:test";import assert from "node:assert/strict";
import {drainage} from "../lib/drainage.mjs";import {Random} from "../lib/simulation.mjs";
test("strict descending routing, deterministic basin labels and mass conservation",()=>{
 const w=15,h=12;
 for(let seed=0;seed<30;seed++){
  const rng=new Random(seed),elevation=Array.from({length:w*h},()=>rng.int(30)),rain=elevation.map(()=>rng.int(7)),spec={width:w,height:h,elevation,rain,diagonal:true,streamThreshold:10},r=drainage(spec);
  assert.deepEqual(r,drainage(spec));assert.equal(r.input,r.retained);
  for(let i=0;i<elevation.length;i++){
   let j=i;while(r.receiver[j]>=0){assert.ok(elevation[j]>elevation[r.receiver[j]]);j=r.receiver[j]}
   assert.equal(r.basin[i],j)
  }
  const expected=rain.slice();for(let i=0;i<rain.length;i++){let j=r.receiver[i];while(j>=0){expected[j]+=rain[i];j=r.receiver[j]}}
  assert.deepEqual(r.flow,expected)
 }
});
test("flat terrain retains flow; a descending row accumulates exactly",()=>{
 const a=drainage({width:4,height:1,elevation:[4,3,2,1],streamThreshold:2});
 assert.deepEqual(a.flow,[1,2,3,4]);assert.deepEqual(a.basin,[3,3,3,3]);assert.equal(a.streams.length,2);
 const b=drainage({width:2,height:2,elevation:[1,1,1,1]});assert.equal(b.sinks.length,4);assert.deepEqual(b.receiver,[-1,-1,-1,-1])
});
