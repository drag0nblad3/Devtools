import test from "node:test";import assert from "node:assert/strict";
import {generationSeed,generationStream,generationIdentity} from "../lib/generation-seeds.mjs";import {solveContent} from "../lib/constraint-content.mjs";
test("addressed streams are independent and typed",()=>{
 const a=generationStream(1,"items",2);generationStream(1,"world").next();assert.equal(a.next(),generationStream(1,"items",2).next());assert.notEqual(generationSeed(1,["a",1]),generationSeed(1,["a","1"]));assert.equal(generationIdentity("x",1,1,{a:2,b:3}),generationIdentity("x",1,1,{b:3,a:2}))
});
const values=[{id:"a",tags:["rare"]},{id:"b"},{id:"c"}],variables=Array.from({length:5},(_,i)=>({id:String(i),domain:["a","b","c"]}));
const allowed=values.flatMap(a=>values.filter(b=>a!==b).map(b=>[a.id,b.id]));
test("adjacency, quotas, costs and reproducibility",()=>{
 const spec={values,variables,relations:variables.slice(1).map((v,i)=>({a:String(i),b:v.id,allowed})),limits:[{tag:"rare",min:2,max:2},{costs:{a:2,b:1},max:6}]};
 for(let seed=0;seed<30;seed++){
  const a=solveContent(spec,{seed});assert.deepEqual(a,solveContent(spec,{seed}));assert.equal(a.status,"solved");
  const ids=a.assignment.map(x=>x.value);assert.equal(ids.filter(x=>x==="a").length,2);assert.ok(ids.reduce((n,x)=>n+({a:2,b:1,c:0}[x]),0)<=6);assert.ok(ids.slice(1).every((x,i)=>x!==ids[i]))
 }
 assert.equal(solveContent(spec,{maxWork:1}).status,"budget");
 assert.equal(solveContent({...spec,limits:[{tag:"rare",min:6}]}).status,"unsatisfiable")
});
test("exhaustive tiny oracle distinguishes impossible from budget",()=>{
 for(let mask=0;mask<16;mask++){
  const v=[{id:"0"},{id:"1"}],vs=[{id:"x",domain:["0","1"]},{id:"y",domain:["0","1"]},{id:"z",domain:["0","1"]}],pairs=[];
  for(let i=0;i<4;i++)if(mask&(1<<i))pairs.push([String(i>>1),String(i&1)]);
  const spec={values:v,variables:vs,relations:[{a:"x",b:"y",allowed:pairs},{a:"y",b:"z",allowed:pairs},{a:"z",b:"x",allowed:pairs}],limits:[{costs:{"1":1},min:1,max:2}]};
  const exists=Array.from({length:8},(_,i)=>[String(i>>2),String(i>>1&1),String(i&1)]).some(a=>a.filter(x=>x==="1").length>=1&&a.filter(x=>x==="1").length<=2&&[0,1,2].every(i=>pairs.some(p=>p[0]===a[i]&&p[1]===a[(i+1)%3])));
  assert.equal(solveContent(spec).status,exists?"solved":"unsatisfiable")
 }
});
