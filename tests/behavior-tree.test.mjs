import test from "node:test";
import assert from "node:assert/strict";
import {BehaviorTree} from "../lib/behavior-tree.mjs";
const spec={root:"root",nodes:[
 {id:"root",type:"selector",children:["escape","work"]},
 {id:"escape",type:"sequence",children:["danger","run"]},
 {id:"danger",type:"condition",name:"danger"},
 {id:"run",type:"action",name:"retreat"},
 {id:"work",type:"sequence",children:["ready","act"]},
 {id:"ready",type:"condition",name:"ready"},
 {id:"act",type:"action",name:"gather"}]};
function next(t,condition,budget=1){let r;do{r=t.advance(budget,condition);assert.ok(r.used<=budget)}while(r.status==="budget");return r}
test("selector fallback, sequence memory and explicit action results",()=>{
 const t=new BehaviorTree(spec),checks=[];
 const condition=name=>{checks.push(name);return name==="ready"};
 const q=next(t,condition);assert.equal(q.action,"gather");assert.deepEqual(checks,["danger","ready"]);
 assert.equal(t.advance(5,()=>assert.fail()).status,"awaiting_receipt");assert.equal(t.acknowledge(q.token+1,true),false);assert.equal(t.reset(),false);
 assert.ok(t.acknowledge(q.token,true));assert.equal(next(t,()=>assert.fail()).status,"success");assert.equal(t.advance(5,()=>assert.fail()).used,0);
 assert.ok(t.reset());const q2=next(t,()=>true);assert.equal(q2.action,"retreat");assert.ok(t.acknowledge(q2.token,false));
 const q3=next(t,()=>true);assert.equal(q3.action,"gather");assert.ok(t.acknowledge(q3.token,false));assert.equal(next(t,()=>true).status,"failure");
});
test("pending cancellation prevents stale acknowledgements",()=>{
 const t=new BehaviorTree(spec),a=next(t,()=>true);
 assert.ok(t.cancel(a.token));assert.equal(t.acknowledge(a.token,true),false);
 const b=next(t,()=>true);assert.ok(b.token>a.token);
});
test("deep tree processes within budget without recursive calls",()=>{
 const nodes=Array.from({length:5000},(_,i)=>i===4999?{id:String(i),type:"condition",name:"ok"}:{id:String(i),type:"sequence",children:[String(i+1)]});
 const t=new BehaviorTree({root:"0",nodes});assert.equal(next(t,()=>true,17).status,"success");
});
test("invalid graphs and nonboolean conditions rejected",()=>{
 assert.throws(()=>new BehaviorTree({root:"x",nodes:[{id:"x",type:"sequence",children:["x"]}]}));
 assert.throws(()=>new BehaviorTree({root:"x",nodes:[{id:"x",type:"sequence",children:["y","y"]},{id:"y",type:"action",name:"go"}]}));
 const t=new BehaviorTree(spec);assert.throws(()=>t.advance(100,()=>1));assert.equal(next(t,()=>true).action,"retreat");
});
