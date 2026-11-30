import test from "node:test";
import assert from "node:assert/strict";
import {DependencyJobs} from "../lib/dependency-jobs.mjs";
test("diamond dependency graph runs only after prerequisites and respects work caps",()=>{
 const completed=[],work=(id,need,parents=[])=>n=>{
  assert.ok(parents.every(p=>completed.includes(p)));const used=Math.min(n,need);need-=used;if(need===0)completed.push(id);return {used,done:need===0}
 };
 const g=new DependencyJobs([{id:"d",depends:["b","c"],step:work("d",2,["b","c"])},{id:"c",depends:["a"],step:work("c",7,["a"])},{id:"b",depends:["a"],step:work("b",3,["a"])},{id:"a",depends:[],step:work("a",5)}]);
 let total=0,r;do{r=g.run(2,{quantum:1});assert.ok(r.used<=2);total+=r.used}while(r.status==="pending");
 assert.equal(total,17);assert.equal(completed[0],"a");assert.equal(completed.at(-1),"d");assert.ok(g.report().every(j=>j.status==="complete"));
});
test("failed job blocks descendants but not independent work",()=>{
 const ok=()=>({used:1,done:true}),g=new DependencyJobs([{id:"a",depends:[],step:()=>{throw Error("failure")}},{id:"b",depends:["a"],step:()=>assert.fail()},{id:"c",depends:["b"],step:()=>assert.fail()},{id:"d",depends:[],step:ok}]);
 assert.equal(g.run(8).status,"complete");
 assert.deepEqual(g.report().map(j=>j.status),["failed","blocked","blocked","complete"]);
});
test("cyclic, missing and duplicate dependencies rejected before running",()=>{
 const step=()=>assert.fail(),a={id:"a",depends:["b"],step},b={id:"b",depends:["a"],step};
 assert.throws(()=>new DependencyJobs([a,b]));assert.throws(()=>new DependencyJobs([a]));assert.throws(()=>new DependencyJobs([{...a,depends:["b","b"]},{...b,depends:[]}]));
});
test("round-robin and zero-work completions have explicit callback cap",()=>{
 const calls=[],g=new DependencyJobs(["a","b","c"].map(id=>({id,depends:[],step:n=>{calls.push(id);return {used:n,done:false}}})));
 const r=g.run(10,{quantum:1,maxCalls:4});assert.equal(r.calls,4);assert.deepEqual(calls,["a","b","c","a"]);
 const h=new DependencyJobs(Array.from({length:20},(_,i)=>({id:String(i),depends:[],step:()=>({used:0,done:true})})));
 assert.equal(h.run(1,{maxCalls:5}).pending,15);
});
