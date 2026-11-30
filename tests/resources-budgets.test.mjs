import test from "node:test";
import assert from "node:assert/strict";
import {ResourceLedger} from "../lib/resource-ledger.mjs";
import {Needs} from "../lib/needs.mjs";
import {WorkBudget,AdaptiveBudget} from "../lib/work-budget.mjs";
test("resource transfers are atomic, capacity constrained and revision checked",()=>{
 const l=new ResourceLedger();l.define("a","food",{balance:10});l.define("b","food",{limit:4});
 const revision=l.revision;assert.equal(l.transfer("a","b","food",5).status,"capacity");assert.equal(l.get("a","food").balance,10);assert.equal(l.revision,revision);
 assert.equal(l.transfer("a","b","food",3,{expectedRevision:revision}).status,"committed");
 assert.equal(l.transfer("a","b","food",1,{expectedRevision:revision}).status,"stale");assert.equal(l.get("b","food").balance,3);
 assert.deepEqual(ResourceLedger.restore(l.checkpoint()).snapshot(),l.snapshot());
});
test("multi-resource exchange, duplicate legs and explicit consumption",()=>{
 const l=new ResourceLedger();for(const [owner,resource,balance] of [["a","food",5],["b","food",0],["a","ore",0],["b","ore",2]])l.define(owner,resource,{balance});
 const trade=[{owner:"a",resource:"food",delta:-2},{owner:"b",resource:"food",delta:2},{owner:"b",resource:"ore",delta:-2},{owner:"a",resource:"ore",delta:2}];
 assert.equal(l.transact(trade).status,"committed");
 assert.equal(l.transact(trade).status,"insufficient");assert.equal(l.get("a","food").balance,3);
 assert.equal(l.transact([{owner:"a",resource:"food",delta:-1}]).status,"unbalanced");
 assert.equal(l.transact([{owner:"a",resource:"food",delta:-1}],{allowExternal:true}).status,"committed");
 const same=[{owner:"a",resource:"food",delta:-2},{owner:"a",resource:"food",delta:2}];assert.equal(l.transact(same).changed,0);
});
test("integer ledger aggregates safely even near numeric bounds",()=>{
 const l=new ResourceLedger();l.define("a","x",{balance:Number.MAX_SAFE_INTEGER});l.define("b","x");
 assert.equal(l.transfer("a","b","x",Number.MAX_SAFE_INTEGER).status,"committed");assert.equal(l.get("b","x").balance,Number.MAX_SAFE_INTEGER);
});
test("need hysteresis, effects, expiry and checkpoint parity",()=>{
 const n=new Needs([{id:"energy",value:1,rate:-.1,low:.3,high:.7}]);
 assert.deepEqual(n.advance(8),[{id:"energy",urgent:true,time:8}]);assert.equal(n.apply(8,[{id:"energy",delta:.2}]).length,0);
 const b=Needs.restore(n.checkpoint());assert.deepEqual(n.apply(9,[{id:"energy",delta:.6}]),b.apply(9,[{id:"energy",delta:.6}]));
 assert.equal(n.view()[0].urgent,false);assert.deepEqual(n.checkpoint(),b.checkpoint());
 assert.throws(()=>n.advance(8));
});
test("need updates validate all effects before committing",()=>{
 const n=new Needs([{id:"a",rate:-.1},{id:"b"}]);const before=n.checkpoint();
 assert.throws(()=>n.apply(2,[{id:"a",delta:.2},{id:"missing",delta:.3}]));assert.deepEqual(n.checkpoint(),before);
});
test("weighted work scheduler preserves credit across tiny budgets",()=>{
 const s=new WorkBudget({quantum:2}),work={a:0,b:0};
 for(const id of ["a","b"])s.add(id,n=>{work[id]+=n;return {used:n,done:false}},{weight:id==="a"?1:2});
 for(let i=0;i<60;i++)assert.equal(s.run(1).used,1);
 assert.deepEqual(work,{a:20,b:40});
});
test("work completion, cancellation, failure isolation and exact bounds",()=>{
 const s=new WorkBudget({quantum:3});s.add("cancel",()=>{throw Error("unexpected")});s.cancel("cancel");
 s.add("bad",n=>({used:n+1,done:false}));s.add("ok",n=>({used:Math.min(2,n),done:true}));
 const a=s.run(3);assert.deepEqual(a.completed,["ok"]);assert.equal(a.failed[0].id,"bad");assert.equal(a.used,2);assert.equal(a.pending,0);
});
test("adaptive controller cuts overloaded budgets and raises only on sustained saturated headroom",()=>{
 const a=new AdaptiveBudget({initial:100,min:20,max:120,targetMs:4,alpha:1,upAfter:3});
 assert.equal(a.observe(8).budget,80);for(let i=0;i<5;i++)a.observe(1,{saturated:false});assert.equal(a.value,80);
 assert.equal(a.observe(1).budget,80);assert.equal(a.observe(1).budget,80);assert.equal(a.observe(1).budget,96);
 for(let i=0;i<10;i++)a.observe(8);assert.equal(a.value,20);
});
