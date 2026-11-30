import test from "node:test";
import assert from "node:assert/strict";
import {GranularLattice} from "../lib/granular-lattice.mjs";
import {FatigueTracker} from "../lib/fatigue.mjs";
test("granular materials support different mobility without losing material",()=>{
 const g=new GranularLattice(5,5,{seed:12});
 g.place(1,1,0,65535);g.place(1,2,0,1);g.place(3,1,0,65535);g.place(3,2,0,2);
 g.step({materials:[{id:1,slideChance:0},{id:2,slideChance:1}]});
 assert.equal(g.sample(1,2),1);assert.equal(g.sample(3,2),0);assert.equal(g.count,2);
 const h=new GranularLattice(2,3);h.place(0,2,0,1);h.place(1,2,0,2);
 h.step({materials:[{id:1,fallChance:0}]});assert.equal(h.sample(0,2),1);assert.equal(h.sample(1,1),2);
 const before=h.checkpoint();assert.throws(()=>h.step({materials:[{id:1,slideChance:2}]}));assert.deepEqual(h.checkpoint(),before);
});
test("material probabilities restore exact RNG continuation",()=>{
 const a=new GranularLattice(6,8,{seed:27});
 for(let y=2;y<8;y++)a.place(2,y,0,4);
 const options={materials:[{id:4,fallChance:.4,slideChance:.3}]};
 a.step(options);const b=GranularLattice.restore(a.checkpoint());
 for(let i=0;i<20;i++)assert.deepEqual(a.step(options),b.step(options));
 assert.deepEqual(a.checkpoint(),b.checkpoint());
});
test("fatigue accumulates above endurance, fails at residual capacity and supports repair",()=>{
 const f=new FatigueTracker();f.add("a",{endurance:.5,rate:.2});f.add("b",{endurance:.5,rate:.2});
 f.apply([{id:"a",ratio:.4},{id:"b",ratio:.75}]);
 assert.equal(f.get("a").damage,0);assert.equal(f.get("b").damage,.05);
 f.repair("b",.025);assert.equal(f.get("b").damage,.025);
 const result=f.apply([{id:"b",ratio:1}]);assert.deepEqual(result.failed,["b"]);assert.equal(f.repair("b",1),false);
 assert.deepEqual(FatigueTracker.restore(f.checkpoint()).checkpoint(),f.checkpoint());
});
test("fatigue updates are atomic and zero duration causes no failure",()=>{
 const f=new FatigueTracker();f.add("a");f.add("b");const before=f.checkpoint();
 assert.throws(()=>f.apply([{id:"a",ratio:1},{id:"b",ratio:-1}]));assert.deepEqual(f.checkpoint(),before);
 f.apply([{id:"a",ratio:2}],{duration:0});assert.deepEqual(f.checkpoint(),before);
 assert.equal(f.apply([{id:"a",ratio:2}],{expectedRevision:0}).status,"stale");
});
