import test from "node:test";import assert from "node:assert/strict";
import {WeightedTree} from "../lib/weighted-tree.mjs";import {weightedIndex} from "../lib/generation-seeds.mjs";import {Random} from "../lib/simulation.mjs";import {allocateHabitat} from "../lib/habitat-allocation.mjs";
test("dynamic weighted selection exactly matches linear oracle",()=>{
 const weights=[0,4,1,0,6,2],tree=new WeightedTree(weights),a=new Random(17),b=new Random(17);
 for(let i=0;i<100;i++){
  const k=i%weights.length,w=i%9;weights[k]=w;tree.set(k,w);assert.equal(tree.total,weights.reduce((n,x)=>n+x,0));assert.equal(tree.draw(a),weightedIndex(b,weights))
 }
 const full=new WeightedTree([4294967296,0]);assert.throws(()=>full.set(1,1));assert.equal(full.total,4294967296);assert.equal(full.select(4294967295),0)
});
test("indexed habitat draws preserve allocation and reduce counted work",()=>{
 const sites=Array.from({length:400},(_,i)=>({id:"s"+i,capacity:3,fields:{wet:i%10/9}})),types=[{id:"a",count:300,units:2,ranges:[{field:"wet",ideal:.7}]},{id:"b",count:300,units:1}],spec={sites,types,maxChecks:10000000};
 for(let seed=0;seed<8;seed++){
  const {checks:a,...linear}=allocateHabitat({...spec,seed}),{checks:b,...indexed}=allocateHabitat({...spec,seed,selection:"tree"});
  assert.deepEqual(indexed,linear);assert.equal(indexed.status,"complete");assert.ok(b*8<a,JSON.stringify({a,b}));
  if(seed===0)console.log("HABITAT_SELECTION_COUNTS",JSON.stringify({linear:a,tree:b}))
 }
 assert.equal(allocateHabitat({...spec,selection:"tree",maxChecks:1}).status,"budget")
});
