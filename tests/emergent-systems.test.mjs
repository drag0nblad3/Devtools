import test from "node:test";
import assert from "node:assert/strict";
import {AgentClock} from "../lib/agent-clock.mjs";
import {LocalSignals} from "../lib/local-signals.mjs";
import {ScalarField} from "../lib/scalar-field.mjs";
test("clock bounds work and fairly drains older tasks",()=>{
 const clock=new AgentClock(),order=[];
 for(let i=0;i<300;i++)clock.add(String(i),{step:({id})=>{order.push(id)}});
 for(let i=0;i<10;i++)assert.equal(clock.run(i,{budget:30}).records.length,30);
 assert.equal(new Set(order).size,300);
 assert.equal(clock.run(10,{budget:1}).records[0].id,"0");
});
test("wake and cancel preserve priority; task failures isolated",()=>{
 const clock=new AgentClock(3);
 clock.add("a",{due:10,step:()=>({done:true})});
 clock.add("b",{due:5,step:()=>{throw Error("failure")}});
 clock.add("c",{due:4,step:()=>{}});
 assert.equal(clock.add("d",{step:()=>{}}),false);
 assert.equal(clock.cancel("c"),true);assert.equal(clock.wake("a",2),true);
 assert.deepEqual(clock.run(5).records.map(r=>[r.id,r.status]),[["a","done"],["b","failed"]]);
 assert.equal(clock.run(6).pending,0);assert.throws(()=>clock.run(4));
});
test("late clock skips missed activations and supports dynamic intervals",()=>{
 const c=new AgentClock();c.add("a",{step:()=>({delay:4})});
 assert.equal(c.run(100).records[0].lateBy,100);
 assert.equal(c.run(103).records.length,0);assert.equal(c.run(104).records.length,1);
});
test("signals are local, occluded and detached from other recipients",()=>{
 const s=new LocalSignals(),seen=[];
 s.put("source",0,0,()=>assert.fail());
 s.put("a",1,0,e=>{seen.push(e);e.payload.value=9});
 s.put("b",2,0,e=>seen.push(e));
 s.put("wall",3,0,()=>assert.fail());s.put("far",100,0,()=>assert.fail());
 const payload={value:1};const r=s.emit({x:0,y:0,range:5,now:1,source:"source",payload},{transmission:p=>p.listener==="wall"?0:.5});
 assert.deepEqual(r.delivered,["a","b"]);assert.equal(seen[1].payload.value,1);assert.equal(payload.value,1);
 assert.equal(seen[1].strength,.5);assert.equal("source" in seen[1],false);
});
test("signal limits explicit and listener positions can change",()=>{
 const s=new LocalSignals();for(let i=0;i<4;i++)s.put(String(i),i,0,()=>{});
 const e={x:0,y:0,range:10,now:0,payload:"tap"};
 assert.equal(s.emit(e,{maxChecks:1}).status,"budget");s.put("0",100,0,()=>{});s.remove("1");
 assert.deepEqual(s.emit(e).delivered,["2","3"]);
});
test("diffusion conserves mass and has no wraparound or wall leaks",()=>{
 const f=new ScalarField(5,3,{blocked:[[2,0],[2,1],[2,2]]});f.add(0,0,0,20);
 for(let i=0;i<100;i++)f.step();
 assert.ok(Math.abs(f.mass()-20)<1e-10);assert.equal(f.get(3,1),0);
 assert.ok(f.get(1,0)>0);assert.throws(()=>f.add(2,1,0,1));
});
test("3D field spreads between layers and decays predictably",()=>{
 const f=new ScalarField(3,3,{depth:3});f.add(1,1,1,10);f.step({x:.1,y:.1,z:.1,decay:.2});
 assert.ok(Math.abs(f.mass()-8)<1e-12);assert.ok(Math.abs(f.get(1,1,2)-.8)<1e-12);
 assert.ok(f.gradient(1,1,0)[2]>0);const copy=f.snapshot();copy.fill(100);
 assert.ok(Math.abs(f.mass()-8)<1e-12);assert.equal(f.take(1,1,2,100),.8);
 assert.throws(()=>f.step({x:.5,y:.5,z:.5}));assert.ok(f.snapshot().every(v=>v>=0));
});
test("single-cell and anisotropic diffusion respect boundaries",()=>{
 const f=new ScalarField(1,1);f.add(0,0,0,2);f.step({x:.5,y:0});assert.equal(f.mass(),2);
 const g=new ScalarField(2,2);g.add(0,0,0,2);g.step({x:0,y:.5});assert.deepEqual([...g.snapshot()],[1,0,1,0]);
});
