import test from "node:test";
import assert from "node:assert/strict";
import {SpanProfiler} from "../lib/span-profiler.mjs";
test("nested spans attribute exclusive time without double counting",()=>{
 const p=new SpanProfiler(),frame=p.begin("frame",0),ai=p.begin("ai",1),route=p.begin("route",2);
 p.end(route,6);p.end(ai,8);const render=p.begin("render",8);p.end(render,10);p.end(frame,11);
 const r=p.report(),g=Object.fromEntries(r.groups.map(x=>[x.name,x]));
 assert.equal(r.rootTime,11);assert.equal(g.ai.inclusive,7);assert.equal(g.ai.exclusive,3);assert.equal(g.route.exclusive,4);assert.equal(g.frame.exclusive,2);assert.equal(r.groups.reduce((s,x)=>s+x.exclusive,0),11);assert.equal(r.groups[0].name,"route");
});
test("recent sample percentiles bounded; lifetime totals retained",()=>{
 const p=new SpanProfiler({samplesPerGroup:3});let t=0;
 for(let i=1;i<=5;i++){const token=p.begin("work",t);t+=i;p.end(token,t)}
 const g=p.report().groups[0];assert.equal(g.count,5);assert.equal(g.inclusive,15);assert.equal(g.samples,3);assert.equal(g.p50,4);assert.equal(g.p95,5);
});
test("group overflow aggregates and out-of-order spans rejected",()=>{
 const p=new SpanProfiler({maxGroups:1}),a=p.begin("a",0),b=p.begin("b",1);
 assert.throws(()=>p.end(a,2));assert.throws(()=>p.report());p.end(b,2);p.end(a,3);
 const c=p.begin("c",3);p.end(c,4);const r=p.report();assert.equal(r.groups.length,2);assert.equal(r.groups.find(g=>g.name===null).count,2);
 assert.throws(()=>p.begin("a",2));
});
