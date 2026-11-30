import test from "node:test";
import assert from "node:assert/strict";
import {ActionSession} from "../lib/action-session.mjs";
const adapter={id:"fixture-actions",version:1,
 invariant:s=>Number.isSafeInteger(s.value)&&s.value>=0,
 validate:(s,c)=>({legal:["move","draw","reveal","bad"].includes(c.kind)&&s.value>0,reason:"fixture"}),
 apply:(s,c,rng)=>{
  if(c.kind==="bad"){rng.int(6);return {state:{value:-1},revealed:false,reversible:true}}
  if(c.kind==="draw")s.value+=rng.int(6);
  if(c.kind==="move")s.value--;
  return {state:s,revealed:c.kind==="reveal",reversible:true,events:[{kind:c.kind}]}
 }};
test("preview is pure, stale and mismatched commands reject; undo revisions advance",()=>{
 const a=new ActionSession(adapter,{value:5});
 const p=a.preview({kind:"move"});assert.equal(a.view().value,5);
 assert.equal(a.commit({kind:"draw"},{preview:p}).status,"preview_mismatch");
 assert.equal(a.commit(p.command,{preview:p}).status,"committed");
 assert.equal(a.view().value,4);assert.equal(a.commit(p.command,{preview:p}).status,"stale");
 assert.equal(a.undo().status,"undone");assert.equal(a.view().value,5);assert.equal(a.revision,2);
});
test("randomness and information disclosures are undo barriers",()=>{
 const a=new ActionSession(adapter,{value:5},{seed:73});
 a.commit({kind:"move"});const r=a.commit({kind:"draw"});
 assert.equal(r.randomCalls,1);assert.equal(r.canUndo,false);assert.equal(a.undo().status,"unavailable");
 a.commit({kind:"move"});a.commit({kind:"reveal"});assert.equal(a.undo().status,"unavailable");
});
test("failed stochastic execution preserves exact state and RNG",()=>{
 const a=new ActionSession(adapter,{value:5},{seed:73}),before=a.checkpoint();
 assert.throws(()=>a.commit({kind:"bad"}));assert.deepEqual(a.checkpoint(),before);
 const b=new ActionSession(adapter,null,{checkpoint:before});
 assert.deepEqual(a.commit({kind:"draw"}),b.commit({kind:"draw"}));assert.deepEqual(a.checkpoint(),b.checkpoint());
 assert.equal(a.commit({kind:"unknown"}).status,"illegal");
});

test("retained RNG receipt cannot mutate published state after execution",()=>{
 let retained;const a=new ActionSession({...adapter,apply:(s,c,r)=>{retained=r;return adapter.apply(s,c,r)}},{value:5});
 a.commit({kind:"draw"});const before=a.checkpoint();assert.throws(()=>retained.int(6),/expired/);assert.deepEqual(a.checkpoint(),before);
});
