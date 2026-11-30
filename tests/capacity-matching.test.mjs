import test from "node:test";import assert from "node:assert/strict";
import {matchCapacity} from "../lib/capacity-matching.mjs";
test("residual rerouting repairs a greedy dead end",()=>{
 const supplies=[{id:"a",quantity:2},{id:"b",quantity:2}],demands=[{id:"x",quantity:2},{id:"y",quantity:2}],links=[{supply:"a",demand:"x"},{supply:"a",demand:"y"},{supply:"b",demand:"x"}],spec={supplies,demands,links};
 const a=matchCapacity(spec);assert.equal(a.status,"complete");assert.equal(a.flow,4);assert.deepEqual(a.allocations,[{supply:"a",demand:"y",quantity:2},{supply:"b",demand:"x",quantity:2}]);assert.deepEqual(a,matchCapacity({supplies:[...supplies].reverse(),demands:[...demands].reverse(),links:[...links].reverse()}));
 assert.equal(matchCapacity({...spec,maxChecks:1}).status,"budget")
});
test("all tiny binary compatibility graphs agree with exhaustive optimum and min cut",()=>{
 for(let mask=0;mask<16;mask++){
  const supplies=[{id:"a",quantity:2},{id:"b",quantity:1}],demands=[{id:"x",quantity:1},{id:"y",quantity:2}],links=[];
  for(let i=0;i<4;i++)if(mask&(1<<i))links.push({supply:supplies[i>>1].id,demand:demands[i&1].id,capacity:2});
  let best=0;for(let a=0;a<=2;a++)for(let b=0;b<=2;b++)for(let c=0;c<=2;c++)for(let d=0;d<=2;d++){
   const v=[a,b,c,d];if(v.some((n,i)=>n&&!(mask&(1<<i)))||a+b>2||c+d>1||a+c>1||b+d>2)continue;best=Math.max(best,a+b+c+d)
  }
  const r=matchCapacity({supplies,demands,links});assert.equal(r.flow,best);assert.equal(r.status,best===3?"complete":"shortfall");if(r.cut)assert.equal(r.cut.capacity,best)
 }
});
