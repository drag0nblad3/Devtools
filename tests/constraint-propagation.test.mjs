import test from "node:test";import assert from "node:assert/strict";
import {solveContent} from "../lib/constraint-content.mjs";
test("dirty constraint propagation matches full sweep including contradictions and scoped costs",()=>{
 const values=[{id:"a",tags:["red"]},{id:"b"},{id:"c"}],variables=Array.from({length:6},(_,i)=>({id:String(i),domain:["a","b","c"]}));
 for(let seed=0;seed<48;seed++){
  const allowed=values.flatMap((a,i)=>values.filter((b,j)=>(i*3+j+seed)%4!==0).map(b=>[a.id,b.id]));
  const spec={values,variables,relations:variables.map((v,i)=>({a:v.id,b:String((i+1)%6),allowed})),limits:[{tag:"red",min:seed%4,max:3},{scope:["0","1","4"],costs:{a:2,b:1},min:seed%3,max:4}]};
  const a=solveContent(spec,{seed}),b=solveContent(spec,{seed,propagation:"dirty"});
  assert.equal(b.status,a.status);assert.deepEqual(b.assignment,a.assignment);
 }
});
test("dirty propagation reduces compatibility checks on independent local chains",()=>{
 const values=[{id:"a"},{id:"b"},{id:"c"}],variables=Array.from({length:240},(_,i)=>({id:String(i),domain:["a","b","c"]}));
 const allowed=values.flatMap(a=>values.filter(b=>a!==b).map(b=>[a.id,b.id]));
 const spec={values,variables,relations:variables.filter((_,i)=>i%12!==11).map(v=>({a:v.id,b:String(Number(v.id)+1),allowed}))};
 const full=solveContent(spec,{seed:8,maxWork:10000000}),dirty=solveContent(spec,{seed:8,maxWork:10000000,propagation:"dirty"});
 assert.equal(full.status,"solved");assert.equal(dirty.status,"solved");assert.deepEqual(dirty.assignment,full.assignment);
 assert.ok(dirty.work*10<full.work,JSON.stringify({full:full.work,dirty:dirty.work}));
 console.log("CONSTRAINT_PROPAGATION_COUNTS",JSON.stringify({full:full.work,dirty:dirty.work,nodes:dirty.nodes}));
 assert.equal(solveContent(spec,{propagation:"dirty",maxWork:1}).status,"budget");
});
