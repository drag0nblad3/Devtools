import test from "node:test";import assert from "node:assert/strict";import {allocateHabitat} from "../lib/habitat-allocation.mjs";import {ProceduralFields} from "../lib/procedural-fields.mjs";
test("environmental suitability and shared capacity accounting",()=>{
 const fields=new ProceduralFields(7,[{id:"wet",frequency:.1,octaves:2}]),sites=Array.from({length:64},(_,i)=>({id:String(i),capacity:8,fields:fields.sample(i%8,Math.floor(i/8)).fields})),types=[{id:"wet",count:20,units:2,ranges:[{field:"wet",min:.4,max:1,ideal:.7}]},{id:"any",count:30,units:3}];
 const spec={sites,types,seed:19},a=allocateHabitat(spec);assert.equal(a.status,"complete");assert.deepEqual(a,allocateHabitat({...spec,sites:[...sites].reverse(),types:[...types].reverse()}));
 for(const s of sites){const used=a.allocations.filter(x=>x.site===s.id).reduce((n,x)=>n+x.count*x.units,0);assert.equal(used+a.remaining.find(x=>x.site===s.id).capacity,s.capacity)}
 assert.ok(a.allocations.filter(x=>x.type==="wet").every(x=>sites.find(s=>s.id===x.site).fields.wet>=.4));
 assert.equal(allocateHabitat({...spec,maxChecks:1}).status,"budget")
});
test("competing populations cannot exceed capacity; absent fields are not inferred",()=>{
 const a=allocateHabitat({sites:[{id:"one",capacity:4,fields:{}}],types:[{id:"a",count:3,units:2},{id:"b",count:1,ranges:[{field:"water"}]}]});
 assert.equal(a.status,"shortfall");assert.equal(a.remaining[0].capacity,0);assert.equal(a.allocations[0].count,2);assert.equal(a.shortfalls.length,2)
});
