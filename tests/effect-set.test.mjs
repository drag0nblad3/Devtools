import test from "node:test";
import assert from "node:assert/strict";
import {EffectSet} from "../lib/effect-set.mjs";
const defs=[{id:"bonus",policy:"stack",maxStacks:2,priority:0,modifiers:[{stat:"value",op:"add",value:2}],triggers:[{event:"pulse",action:"notify"}]},{id:"scale",policy:"refresh",priority:2,modifiers:[{stat:"value",op:"multiply",value:2}]},{id:"lock",policy:"reject"},{id:"replace",policy:"replace",priority:3,modifiers:[{stat:"value",op:"min",value:20}]}];
test("ordered modifiers, stack cap, refresh, replace and expiry",()=>{
 const f=new EffectSet(defs);f.apply("scale",{duration:3});f.apply("bonus",{duration:2});f.apply("bonus",{duration:4});
 assert.equal(f.apply("bonus").status,"stack_limit");assert.equal(f.evaluate("value",10).value,28);
 assert.equal(f.triggers("pulse").length,2);f.apply("replace");assert.equal(f.evaluate("value",10).value,20);
 assert.equal(f.apply("replace").removed.length,1);f.apply("lock");assert.equal(f.apply("lock").status,"duplicate");
 assert.equal(f.advance(2).length,1);assert.equal(f.apply("scale",{duration:5}).status,"refreshed");assert.equal(f.advance(4).length,1);
 assert.equal(f.evaluate("value",5).value,10);assert.equal(f.advance(7).length,1);assert.equal(f.evaluate("value",5).value,5);
});
test("checkpoint preserves exact order and fails atomically for other definitions",()=>{
 const a=new EffectSet(defs),b=new EffectSet(defs);a.apply("bonus",{duration:5,source:"origin"});a.advance(2);b.restore(a.checkpoint());
 assert.deepEqual(a.checkpoint(),b.checkpoint());assert.deepEqual(a.evaluate("value",1),b.evaluate("value",1));assert.deepEqual(a.advance(5),b.advance(5));
 const before=b.checkpoint();assert.throws(()=>b.restore(new EffectSet([]).checkpoint()));assert.deepEqual(b.checkpoint(),before);
});
