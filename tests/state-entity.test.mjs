import test from "node:test";
import assert from "node:assert/strict";
import {StateDelta} from "../lib/state-delta.mjs";
import {EntityTable} from "../lib/entity-table.mjs";
const set=(id,value)=>({type:"set",id,value}),del=id=>({type:"delete",id});
test("paged deltas reproduce authoritative state and detach values",()=>{
 const a=new StateDelta("world");a.transact([set("a",{x:1})]);const b=StateDelta.fromSnapshot(a.snapshot());
 const v={x:2};a.transact([set("a",v),set("b",null)]);v.x=9;a.transact([del("a")]);a.transact([set("c",[3])]);
 let d;do{d=a.since(b.revision,{maxBatches:1});assert.equal(b.apply(d).status,"applied")}while(d.more);
 assert.deepEqual(b.snapshot(),a.snapshot());assert.equal(a.get("a"),undefined);assert.equal(b.get("b"),null);
});
test("history expiration, wrong stream and stale base are explicit",()=>{
 const a=new StateDelta("a",{historyLimit:2});for(let i=0;i<4;i++)a.transact([set("x",i)]);
 assert.equal(a.since(1).status,"snapshot_required");assert.equal(a.since(2).batches.length,2);
 const b=new StateDelta("b");assert.equal(b.apply(a.since(2)).status,"stale_or_wrong_stream");
 assert.equal(a.transact([set("x",9)],{expectedRevision:3}).status,"stale");
});
test("invalid transaction or later delta batch publishes nothing",()=>{
 const a=new StateDelta("a",{capacity:2});a.transact([set("a",1)]);const original=a.snapshot();
 assert.throws(()=>a.transact([set("b",2),del("missing")]));assert.throws(()=>a.transact([set("b",2),set("c",3)]));assert.deepEqual(a.snapshot(),original);
 const d={status:"delta",stream:"a",base:1,to:3,batches:[{revision:2,ops:[set("b",2)]},{revision:3,ops:[del("missing")]}]};
 assert.throws(()=>a.apply(d));assert.deepEqual(a.snapshot(),original);
});
test("entity IDs survive dense row swaps; absent component differs from zero",()=>{
 const t=new EntityTable(["x","hp","team"],{capacity:3}),a=t.create({x:0,hp:5}),b=t.create({x:1}),c=t.create({x:2,team:3});
 assert.equal(t.create(),null);assert.equal(t.get(a,"x"),0);assert.equal(t.get(b,"hp"),undefined);
 assert.ok(t.remove(b));assert.deepEqual(t.read(c),{x:2,team:3});const d=t.create({hp:0});
 assert.ok(d>c);assert.equal(t.read(b),null);assert.equal(t.get(d,"hp"),0);
 assert.deepEqual(t.query(["x"],{exclude:["team"]}).ids,[a]);assert.ok(t.unset(a,"hp"));assert.equal(t.has(a,"hp"),false);
});
test("sliced entity queries invalidate after changes and never scan beyond budget",()=>{
 const t=new EntityTable(["x","active"],{capacity:1000});for(let i=0;i<1000;i++)t.create(i%3?{x:i}:{x:i,active:1});
 let cursor=0,ids=[],r;const revision=t.revision;
 do{r=t.query(["active"],{cursor,budget:31,revision});assert.ok(r.scanned<=31);ids.push(...r.ids);cursor=r.cursor}while(r.status==="pending");
 assert.equal(ids.length,334);t.set(ids[0],{x:7});assert.equal(t.query(["active"],{revision}).status,"stale");
 const before=t.read(ids[0]);assert.throws(()=>t.set(ids[0],{x:9,unknown:1}));assert.deepEqual(t.read(ids[0]),before);
});
