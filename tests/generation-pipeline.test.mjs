import test from "node:test";import assert from "node:assert/strict";
import {GenerationPipeline,GenerationCache} from "../lib/generation-pipeline.mjs";import {pipeline,contentBatch} from "../examples/procedural-content.mjs";
test("stage independence, validation, provenance and explicit output budget",()=>{
 const a={id:"a",generate:({seed})=>({status:"complete",content:{seed}})},b={id:"b",requires:["a"],generate:({dependencies})=>({status:"complete",content:dependencies.a})},c={id:"c",generate:()=>({status:"complete",content:1})};
 const x=new GenerationPipeline("p",1,[a,b]),y=new GenerationPipeline("p",1,[c,b,a]);
 const q=x.run(7,{}),r=y.run(7,{});assert.equal(q.status,"complete");assert.deepEqual(q.content.a,r.content.a);assert.deepEqual(q.content.b,r.content.b);assert.equal(q.receipts[1].dependencies[0].hash,q.receipts[0].hash);assert.deepEqual(q,x.run(7,{}));
 assert.equal(x.run(7,{},{maxBytes:1}).status,"budget");
 assert.equal(new GenerationPipeline("p",1,[{...a,validate:()=>false}]).run(1,{}).status,"validation_failed");
 assert.throws(()=>new GenerationPipeline("p",1,[b]));
});
test("integrated procedural packs and reproducible curated portfolio",()=>{
 const a=contentBatch(17,24);assert.deepEqual(a,contentBatch(17,24));assert.ok(a.valid>=8);assert.ok(a.selected.length>=2);
 for(const c of a.selected){const r=pipeline.run(c.seed,{});assert.equal(r.status,"complete");assert.deepEqual(c.content,r.content);assert.ok(r.content.layout.audit.ok);assert.equal(r.content.solvability.status,"reachable")}
});

test("selective regeneration reuses only matching stage inputs and revalidates hits",()=>{
 const calls={a:0,b:0,c:0},make=(id,requires=[],version=1)=>({id,requires,version,generate:({config,dependencies})=>{calls[id]++;return {status:"complete",content:{config,dependencies}}}});
 const stages=[make("a"),make("b",["a"]),make("c")],p=new GenerationPipeline("cache",1,stages),cache=new GenerationCache();
 const first=p.run(12,{a:{n:1}},{cache});assert.deepEqual(calls,{a:1,b:1,c:1});
 const second=p.run(12,{a:{n:2}},{cache});assert.deepEqual(calls,{a:2,b:2,c:1});assert.notEqual(first.hash,second.hash);
 second.content.a.config.n=99;
 assert.deepEqual(p.run(12,{a:{n:2}},{cache}),p.run(12,{a:{n:2}}));assert.deepEqual(calls,{a:3,b:3,c:2});
 const revised=new GenerationPipeline("cache",1,[make("a",[],2),stages[1],stages[2]]);
 revised.run(12,{a:{n:2}},{cache});assert.deepEqual(calls,{a:4,b:3,c:2});
 const rejected=new GenerationPipeline("cache",1,[{...stages[0],validate:()=>false},stages[1],stages[2]]);
 assert.equal(rejected.run(12,{a:{n:2}},{cache}).status,"validation_failed");assert.deepEqual(calls,{a:4,b:3,c:2});
 assert.equal(cache.stats().hits,7);
});
test("cache eviction, detached values and signed zero distinguishable inputs",()=>{
 const cache=new GenerationCache({capacity:1,maxBytes:100000}),p=new GenerationPipeline("z",1,[{id:"a",generate:({config})=>({status:"complete",content:{negative:Object.is(config.n,-0)}})}]);
 assert.equal(p.run(1,{a:{n:-0}},{cache}).content.a.negative,true);
 assert.equal(p.run(1,{a:{n:0}},{cache}).content.a.negative,false);
 assert.equal(cache.stats().evictions,1);assert.equal(cache.stats().entries,1);
 assert.equal(p.run(1,{a:{n:-0}},{cache}).content.a.negative,true);
 cache.clear();assert.equal(cache.stats().bytes,0)
});
