import test from "node:test";
import assert from "node:assert/strict";
import {sealCheckpoint,openCheckpoint,SimulationSession} from "../lib/checkpoint.mjs";
import {AgentClock} from "../lib/agent-clock.mjs";
import {GranularLattice} from "../lib/granular-lattice.mjs";
import {IndividualLearning} from "../lib/individual-learning.mjs";
const adapter={id:"walk",version:1,create:()=>({x:0,t:0}),step:(s,r)=>({x:s.x+r.int(7)-3,t:s.t+1}),done:s=>s.t===100,invariant:s=>Number.isInteger(s.x)&&s.t<=100};
test("session restores exact state and random stream across arbitrary slices",()=>{
 const a=new SimulationSession(adapter,19),b=new SimulationSession(adapter,19);a.advance(100);b.advance(37);
 const c=new SimulationSession(adapter,0,JSON.parse(JSON.stringify(b.checkpoint())));c.advance(63);
 assert.deepEqual(c.checkpoint(),a.checkpoint());
});
test("invalid candidate rolls back state and RNG",()=>{
 const a=new SimulationSession({...adapter,step:(s,r)=>{r.next();s.t=999;return s}},19);
 const before=a.checkpoint();assert.throws(()=>a.advance());assert.deepEqual(a.checkpoint(),before);
});
test("checkpoint verifies schema and hash and detaches data",()=>{
 const data={a:[1]},p=sealCheckpoint("fixture",1,data);data.a.push(2);
 assert.deepEqual(openCheckpoint(p,"fixture",1),{a:[1]});assert.throws(()=>openCheckpoint(p,"fixture",2));
 p.state.a.push(3);assert.throws(()=>openCheckpoint(p,"fixture",1));
 assert.throws(()=>sealCheckpoint("fixture",1,{a:NaN}));
});
test("clock restores overdue tasks and exact tie ordering",()=>{
 const a=new AgentClock(10),events=[];
 const resolve=id=>({now})=>{events.push([id,now]);return {delay:3}};
 for(const id of ["a","b","c"])a.add(id,{step:resolve(id)});
 a.run(5,{budget:1});
 const b=AgentClock.restore(JSON.parse(JSON.stringify(a.checkpoint())),resolve);
 events.length=0;const x=a.run(6,{budget:2}),expected=events.slice();events.length=0;
 assert.deepEqual(b.run(6,{budget:2}),x);assert.deepEqual(events,expected);
 assert.deepEqual(a.checkpoint(),b.checkpoint());
});
test("granular lattice checkpoint preserves material, tick and random ordering",()=>{
 const a=new GranularLattice(7,8,{depth:3,seed:123});
 for(let x=0;x<7;x++)a.place(x,0,1,65535);
 for(let y=3;y<7;y++)for(let x=2;x<5;x++)a.place(x,y,1,2);
 a.step();const b=GranularLattice.restore(JSON.parse(JSON.stringify(a.checkpoint())));
 for(let i=0;i<10;i++)assert.deepEqual(a.step(),b.step());
 assert.deepEqual(a.checkpoint(),b.checkpoint());
});
test("learner restores pending receipt, estimates and private RNG",()=>{
 const actions=[{id:"a",legal:true},{id:"b",legal:true}],a=new IndividualLearning("a",{seed:12,exploration:.8});
 for(let i=0;i<10;i++){const q=a.choose("x",actions);a.reward(q.token,i%2)}
 const q=a.choose("y",actions),b=IndividualLearning.restore(JSON.parse(JSON.stringify(a.checkpoint())));
 assert.ok(a.reward(q.token,1));assert.ok(b.reward(q.token,1));
 for(let i=0;i<40;i++){const x=a.choose("x",actions),y=b.choose("x",actions);assert.deepEqual(x,y);a.reward(x.token,i%2);b.reward(y.token,i%2)}
 assert.deepEqual(a.checkpoint(),b.checkpoint());
});
