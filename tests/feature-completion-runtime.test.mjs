import test from "node:test";
import assert from "node:assert/strict";
import {calibrateHardware} from "../lib/hardware-calibration.mjs";
import {MultirateSystems} from "../lib/multirate-systems.mjs";
import {fingerprint} from "../lib/state-fingerprint.mjs";
test("hardware tuning chooses training winner only after holdout and semantic parity",()=>{
 let now=0;const candidates=[{id:"base",settings:{cost:10}},{id:"fast",settings:{cost:4}},{id:"wrong",settings:{cost:1}}];
 const req={candidates,baselineId:"base",train:[{id:"train"}],holdout:[{id:"hold"}],hardware:"synthetic clock",clock:()=>now,makeCase:(c,w)=>({case:"fixed",workload:w.id,engine:"test",configuration:c.id,run:()=>{now+=c.settings.cost;return {hash:fingerprint(c.id==="wrong"?2:1),metrics:{count:1}}}})};
 const r=calibrateHardware(req);assert.equal(r.selected,"fast");assert.equal(r.training.find(x=>x.id==="wrong").eligible,false);assert.equal(r.status,"evaluated");
 const failed=calibrateHardware({...req,makeCase:(c,w)=>({case:"fixed",workload:w.id,engine:"test",configuration:c.id,run:()=>{now+=w.id==="hold"&&c.id==="fast"?20:c.settings.cost;return {hash:fingerprint(c.id==="wrong"?2:1),metrics:{count:1}}}})});assert.equal(failed.status,"holdout_failed");assert.equal(failed.selected,null);
});
const definitions=()=>[{id:"slow",version:1,period:10,initial:0,step:({state})=>state+1},{id:"fast",version:1,period:2,requires:[{id:"slow",maxAge:9}],initial:0,step:({state,dependencies})=>state+dependencies.slow.state}];
test("multirate dependency ordering, sparse work, checkpoint split equivalence",()=>{
 const a=new MultirateSystems(definitions()),b=new MultirateSystems(definitions());
 const r=a.advance(100);assert.equal(r.status,"complete");assert.equal(r.jobs,62);assert.deepEqual(r.receipts.slice(0,2),[{system:"slow",tick:0},{system:"fast",tick:0}]);
 assert.equal(b.advance(100,{maxJobs:17}).status,"budget");
 const c=new MultirateSystems(definitions(),{checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});assert.equal(c.advance(100).status,"complete");assert.deepEqual(c.checkpoint(),a.checkpoint());
});
test("stale and failed dependency halt without publishing candidate",()=>{
 const a=new MultirateSystems([{id:"slow",version:1,period:10,initial:0,step:()=>1},{id:"fast",version:1,period:1,initial:0,requires:[{id:"slow",maxAge:0}],step:()=>2}]);const r=a.advance(10);assert.equal(r.status,"halted");assert.equal(r.failure.reason,"dependency_stale");assert.deepEqual(a.view("fast"),{tick:0,state:2});
 const b=new MultirateSystems([{id:"broken",version:1,period:1,initial:{n:0},step:({state})=>{state.n=7;throw Error("broken")}}]);assert.equal(b.advance(1).status,"halted");assert.deepEqual(b.view("broken"),{tick:null,state:{n:0}});
});
