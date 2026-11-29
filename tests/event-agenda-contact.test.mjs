import test from "node:test";
import assert from "node:assert/strict";
import {EventAgenda} from "../lib/event-agenda.mjs";
import {resolveImpulses} from "../lib/contact-impulse.mjs";
test("agenda orders due time, priority and insertion, including overdue restoration",()=>{
 const a=new EventAgenda(5),payload={n:1};
 const first=a.add("first",4,payload),second=a.add("second",4,null,{priority:3}),third=a.add("third",4,null,{priority:3});
 payload.n=9;a.add("later",8);
 assert.equal(a.peek().id,second);assert.equal(a.drain(5,1).events[0].id,second);
 const b=EventAgenda.restore(JSON.parse(JSON.stringify(a.checkpoint())));
 assert.deepEqual(a.drain(5),b.drain(5));
 assert.equal(a.peek().due,8);assert.ok(third>first);
});
test("agenda cancellation, reschedule, detached payloads and capacity",()=>{
 const a=new EventAgenda(2),x=a.add("x",3,{n:1}),y=a.add("y",2);assert.equal(a.add("z",1),null);
 assert.ok(a.reschedule(x,1));a.peek().payload.n=9;assert.ok(a.cancel(y));
 assert.equal(a.drain(1).events[0].payload.n,1);assert.throws(()=>a.drain(0));
 assert.throws(()=>a.add("bad",1,NaN));
});
const body=(id,velocity,invMass=1)=>({id,velocity,invMass});
const contact=(extra={})=>({id:"ab",a:"a",b:"b",normal:[1,0,0],...extra});
test("equal-mass elastic impact exchanges velocity and conserves momentum",()=>{
 const ps=[body("a",[1,0,0]),body("b",[-1,0,0])],r=resolveImpulses(ps,[contact({restitution:1})]);
 assert.deepEqual(r.bodies.map(b=>b.velocity),[[-1,0,0],[1,0,0]]);assert.equal(r.contacts[0].normalImpulse,2);assert.equal(ps[0].velocity[0],1);
});
test("static wall friction obeys Coulomb cap and does not change wall velocity",()=>{
 const ps=[body("a",[2,3,0]),body("b",[0,0,0],0)],r=resolveImpulses(ps,[contact({friction:.5})]);
 assert.deepEqual(r.bodies.map(b=>b.velocity),[[0,2,0],[0,0,0]]);
 assert.equal(r.contacts[0].normalImpulse,2);assert.ok(Math.abs(r.contacts[0].tangentImpulse[1])<=1);
});
test("separating contacts create no impulses; contact order is deterministic",()=>{
 const ps=[body("a",[-1,0,0]),body("b",[1,0,0])],r=resolveImpulses(ps,[contact({friction:1})]);
 assert.equal(r.contacts[0].normalImpulse,0);assert.deepEqual(r.bodies.map(b=>b.velocity),ps.map(b=>b.velocity));
 const p=[body("a",[2,0,0]),body("b",[0,0,0]),body("c",[0,0,0])],c=[contact(),{id:"bc",a:"b",b:"c",normal:[1,0,0]}];
 const a=resolveImpulses(p,c,{iterations:32});assert.deepEqual(a,resolveImpulses(p.slice().reverse(),c.slice().reverse(),{iterations:32}));
 assert.ok(a.maxClosing<1e-8);assert.ok(Math.abs(a.bodies.reduce((s,b)=>s+b.velocity[0],0)-2)<1e-10);
});
