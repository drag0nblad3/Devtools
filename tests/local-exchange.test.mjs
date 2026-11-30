import test from "node:test";
import assert from "node:assert/strict";
import {localExchange} from "../examples/local-exchange.mjs";
test("1000 individual agents compete for local resources without global assignment",()=>{
 const a=localExchange(),b=localExchange();
 assert.deepEqual(a,b);assert.equal(a.stats.decisions,20000);assert.equal(a.stats.peak,250);assert.equal(a.stats.late,0);
 assert.ok(a.stats.transfers>0);assert.ok(a.stats.conflicts>0);assert.ok(a.served>0&&a.served<=1000);
 assert.equal(a.total,a.initial);assert.equal(a.trace.recorded,a.stats.transfers*2);assert.equal(a.trace.retained,128);
});
test("different local conditions affect access without changing conservation",()=>{
 const a=localExchange(5,{count:40,ticks:20,stations:1}),b=localExchange(5,{count:40,ticks:20,stations:40});
 assert.equal(a.stats.transfers,10);assert.ok(b.stats.transfers>a.stats.transfers);
 assert.equal(a.total,a.initial);assert.equal(b.total,b.initial);
});
