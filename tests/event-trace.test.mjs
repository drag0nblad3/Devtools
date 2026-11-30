import test from "node:test";
import assert from "node:assert/strict";
import {EventTrace} from "../lib/event-trace.mjs";
test("causal trace supports pagination, filtering and copies",()=>{
 const t=new EventTrace({capacity:4});const payload={value:1};
 const a=t.record({time:0,kind:"sense",actor:"a",payload});payload.value=2;
 const b=t.record({time:1,kind:"plan",actor:"a",parent:a});t.record({time:1,kind:"plan",actor:"b"});
 const c=t.record({time:2,kind:"move",actor:"a",parent:b});
 assert.deepEqual(t.lineage(c).events.map(e=>e.id),[c,b,a]);
 assert.equal(t.lineage(c).events.at(-1).payload.value,1);
 const q=t.query({actor:"a",limit:1});q.events[0].payload.value=9;
 assert.equal(t.query({actor:"a",after:q.cursor}).events.length,2);
 assert.equal(t.lineage(a).events[0].payload.value,1);
 assert.equal(t.lineage(c,{limit:1}).status,"budget");
});
test("ring eviction and kind overflow explicit",()=>{
 const t=new EventTrace({capacity:2,maxKinds:1});
 const a=t.record({time:0,kind:"a"}),b=t.record({time:0,kind:"b",parent:a}),c=t.record({time:1,kind:"c",parent:b});
 assert.deepEqual(t.summary(),{recorded:3,retained:2,evicted:1,kinds:{a:1},other:2});
 assert.equal(t.query().truncated,true);assert.equal(t.lineage(c).status,"evicted");
 assert.equal(t.lineage(c).missing,a);assert.throws(()=>t.record({time:0,kind:"a"}));
});
test("reject invalid parent, non-JSON and oversized payload",()=>{
 const t=new EventTrace({maxPayloadBytes:10});assert.throws(()=>t.record({time:0,kind:"a",parent:1}));
 assert.throws(()=>t.record({time:0,kind:"a",payload:NaN}));
 assert.throws(()=>t.record({time:0,kind:"a",payload:"long payload"}));
 assert.equal(t.summary().recorded,0);
});
