import test from "node:test";
import assert from "node:assert/strict";
import {LocalAgent} from "../lib/local-agent.mjs";
import {SpatialMemory} from "../lib/spatial-memory.mjs";
import {SparseField} from "../lib/sparse-field.mjs";
const json=x=>JSON.parse(JSON.stringify(x));
const policy=()=>({goals:[{id:"finish",legal:true,features:{value:1},target:{done:true}}],actions:[{id:"walk",requires:{at:false},effects:{at:true},cost:1},{id:"work",requires:{at:true},effects:{done:true},cost:1}]});
test("private beliefs and outstanding action receipt survive restore",()=>{
 const a=new LocalAgent("a",{seed:13,halfLife:5,temperature:.5}),source=new LocalAgent("source");
 source.observe({noise:true},1);a.observe({at:false},1);a.receive(source.report("noise",1),2,.8);
 const q=a.decide(2,policy);assert.equal(q.action,"walk");
 const b=LocalAgent.restore(json(a.checkpoint()));
 assert.deepEqual(b.view(3),a.view(3));assert.equal(b.decide(3,policy).token,q.token);
 for(const x of [a,b])assert.ok(x.acknowledge(q.token,true,{at:true},3));
 assert.deepEqual(a.decide(3,policy),b.decide(3,policy));assert.deepEqual(a.checkpoint(),b.checkpoint());
});
test("private agent seeded choice stream continues exactly after restore",()=>{
 const goals=["a","b"].map(id=>({id,legal:true,features:{value:1},target:{done:id}}));
 const actions=goals.map(g=>({id:g.id,requires:{},effects:g.target,cost:1}));
 const p=()=>({goals,actions}),a=new LocalAgent("a",{seed:55,temperature:1,switchMargin:0});
 for(let t=0;t<5;t++){const q=a.decide(t,p);a.cancel(q.token)}
 const b=LocalAgent.restore(json(a.checkpoint()));
 for(let t=5;t<30;t++){const x=a.decide(t,p),y=b.decide(t,p);assert.deepEqual(x,y);a.cancel(x.token);b.cancel(y.token)}
 assert.deepEqual(a.checkpoint(),b.checkpoint());
});
test("spatial memory preserves eviction order, stale entries and revision",()=>{
 const a=new SpatialMemory({capacity:3,maxAge:5});
 a.observe([{cell:[0,0,0],cost:1},{cell:[1,0,0],cost:1}],0);
 a.observe([{cell:[2,0,0],cost:2}],4);a.snapshot(6);
 const b=SpatialMemory.restore(json(a.checkpoint()));
 for(const m of [a,b])m.observe([{cell:[3,0,0],cost:1}],6);
 assert.deepEqual(a.checkpoint(),b.checkpoint());
 assert.deepEqual(a.route([2,0,0],[3,0,0],6),b.route([2,0,0],[3,0,0],6));
});
test("sparse field preserves active insertion order and dynamic barriers",()=>{
 const a=new SparseField(12,8);a.add(7,3,0,2);a.add(1,3,0,4);a.setBlocked(6,3,0);
 a.begin();assert.throws(()=>a.checkpoint());a.cancel();
 const b=SparseField.restore(json(a.checkpoint()));
 for(let t=0;t<10;t++)for(const f of [a,b]){f.begin();while(f.advance(3).status==="pending"){}}
 assert.deepEqual(a.checkpoint(),b.checkpoint());
});
