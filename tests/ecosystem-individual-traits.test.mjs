import {test} from "node:test";
import assert from "node:assert/strict";
import {inheritTraits} from "../lib/ecosystem-traits.mjs";
import {chooseForageIntent} from "../lib/ecosystem-local-foraging.mjs";
import {parasiteLoadStep} from "../lib/ecosystem-parasite-load.mjs";
import {Random} from "../lib/random.mjs";
test("inherited traits are bounded, deterministic and independent of catalog ordering",()=>{
 const catalog=[{id:"speed",min:1,max:5,mutationRate:1,mutationScale:3},{id:"size",min:2,max:10,mutationRate:0,mutationScale:1}],parents=[{speed:2,size:3},{speed:4,size:7}];
 const a=inheritTraits({catalog,parents,rng:new Random(17)}),b=inheritTraits({catalog:[...catalog].reverse(),parents,rng:new Random(17)});
 assert.deepEqual(a,b);assert.ok(a.speed>=1&&a.speed<=5);assert.ok([3,7].includes(a.size));
});
test("local forager refuses unreachable or obsolete observations and avoids excessive risk",()=>{
 const self={hunger:5},preferences=[{type:"food",value:2}],observations=[{id:"far",type:"food",amount:10,distance:1,risk:0,age:9,reachable:true},{id:"blocked",type:"food",amount:10,distance:1,risk:0,age:0,reachable:false},{id:"danger",type:"food",amount:10,distance:1,risk:20,age:0,reachable:true},{id:"safe",type:"food",amount:2,distance:2,risk:0,age:0,reachable:true}];
 assert.equal(chooseForageIntent({self,preferences,observations,maxAge:2}).target,"safe");assert.equal(chooseForageIntent({self,preferences,observations:observations.slice(0,3),maxAge:2}).action,"search");
});
test("parasite load requires existing burden and transfers host mass into parasites, shed material and waste",()=>{
 const args={hostMass:6,parasiteMass:1,attackRate:2,halfSaturation:1,efficiency:.6,shedding:.1,mortality:.2,minimumHostMass:5},r=parasiteLoadStep(args);
 assert.ok(r.hostFailure);assert.ok(Math.abs(r.residual)<1e-9);assert.equal(parasiteLoadStep({...args,parasiteMass:0}).hostMass,6);
});
