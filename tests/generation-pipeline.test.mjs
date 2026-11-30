import test from "node:test";import assert from "node:assert/strict";
import {GenerationPipeline} from "../lib/generation-pipeline.mjs";import {pipeline,contentBatch} from "../examples/procedural-content.mjs";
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
 for(const c of a.selected){const r=pipeline.run(c.seed,{});assert.equal(r.status,"complete");assert.deepEqual(c.content,{seed:c.seed,...r.content});assert.ok(r.content.layout.audit.ok);assert.equal(r.content.solvability.status,"reachable")}
});
