import test from "node:test";
import assert from "node:assert/strict";
import {BehaviorMachine} from "../lib/behavior-machine.mjs";
const spec={id:"worker",version:1,initial:"idle",states:[{id:"idle",transitions:[{id:"danger",to:"flee",guard:"threat"},{id:"work",to:"work",guard:"task",minAge:2}]},{id:"work",transitions:[{id:"rest",to:"idle",guard:null,minAge:3}]},{id:"flee",transitions:[{id:"safe",to:"idle",guard:"safe"}]}]};
test("ordered guards, dwell time and explicit receipt control transitions",()=>{
 const m=new BehaviorMachine(spec);assert.equal(m.propose(1,k=>k==="task").status,"idle");
 const p=m.propose(2,()=>true);assert.equal(p.transition,"danger");assert.equal(m.view().state,"idle");assert.equal(m.propose(3,()=>false).status,"awaiting_receipt");
 assert.equal(m.acknowledge(p.token+1,true,3),false);assert.ok(m.acknowledge(p.token,false,3));assert.equal(m.view().state,"idle");
 const w=m.propose(3,k=>k==="task");assert.ok(m.acknowledge(w.token,true,4));assert.equal(m.view().state,"work");assert.equal(m.propose(6,()=>true).status,"idle");assert.equal(m.propose(7,()=>false).transition,"rest");
});
test("behavior checkpoints preserve pending transition and validate graph",()=>{
 const a=new BehaviorMachine(spec),q=a.propose(3,k=>k==="task"),b=BehaviorMachine.restore(JSON.parse(JSON.stringify(a.checkpoint())),spec);
 assert.deepEqual(a.view(),b.view());for(const m of [a,b])m.acknowledge(q.token,true,4);
 assert.deepEqual(a.checkpoint(),b.checkpoint());assert.throws(()=>BehaviorMachine.restore(a.checkpoint(),{...spec,version:2}));
 assert.throws(()=>new BehaviorMachine({...spec,initial:"missing"}));assert.throws(()=>a.propose(2,()=>true));
});
