import test from "node:test";
import assert from "node:assert/strict";
import {inverseLinkDynamics} from "../lib/link-inverse-dynamics.mjs";
import {auditSweptLimbBounds} from "../lib/swept-limb-bounds.mjs";
import {selectRecoveryCandidate} from "../lib/recovery-candidate-search.mjs";
import {planLocomotionWork} from "../lib/locomotion-work-budget.mjs";
test("tree inverse dynamics accumulates inertia, gravity and external forces",()=>{
 const I=[[1,0,0],[0,1,0],[0,0,1]],base={id:"root",parent:null,center:[0,0,0],joint:[0,0,0],mass:1,inertia:I,acceleration:[0,0,0],angularVelocity:[0,0,0],angularAcceleration:[0,0,0],loads:[]};
 const child={...base,id:"leg",parent:"root",center:[1,0,0],axis:[0,0,1],maxTorque:9};
 const d=inverseLinkDynamics({links:[base,child]});assert.equal(d.withinLimits,false);assert.ok(Math.abs(d.joints[0].torque-9.8)<1e-8);assert.deepEqual(d.roots[0].force,[0,19.6,0]);
 const balanced=inverseLinkDynamics({links:[base,{...child,loads:[{position:[1,0,0],force:[0,9.8,0]}]}]});assert.equal(balanced.withinLimits,true);assert.equal(balanced.joints[0].torque,0);
 assert.equal(inverseLinkDynamics({links:[base,child],maxChecks:1}).status,"budget");
});
test("continuous linear limb sweep cannot skip a thin wall between endpoints",()=>{
 const m={id:"leg",a0:[-2,0,0],b0:[-2,1,0],a1:[2,0,0],b1:[2,1,0],radius:.1},wall={id:"wall",min:[-.1,-1,-1],max:[.1,2,1]};
 assert.equal(auditSweptLimbBounds({motions:[m],obstacles:[wall]}).status,"possible_contact");
 assert.equal(auditSweptLimbBounds({motions:[m],obstacles:[{...wall,min:[-.1,-1,2],max:[.1,2,3]}]}).status,"clear");
 assert.equal(auditSweptLimbBounds({motions:[m],obstacles:[wall],maxChecks:0}).status,"budget");
});
test("recovery selection only tests observed supports and bounded evidence",()=>{
 const r=selectRecoveryCandidate({candidates:[{id:"hidden",cost:0,supports:["secret"]},{id:"blocked",cost:1,supports:["floor"]},{id:"valid",cost:2,supports:["floor"]}],observedSupports:["floor"],check:c=>({status:c.id==="valid"?"clear":"blocked",checks:2})});assert.equal(r.id,"valid");assert.equal(r.attempts,2);
});
test("crowd planning prioritizes critical work and reports overload",()=>{
 const actors=Array.from({length:1000},(_,i)=>({id:"a"+i,cost:10,lastPlan:i%20,interval:5,importance:i,critical:i<8,dirty:false}));
 const a=planLocomotionWork({actors,tick:20,budget:100});assert.equal(a.spent,100);assert.ok(Array.from({length:8},(_,i)=>"a"+i).every(id=>a.jobs.includes(id)));assert.equal(planLocomotionWork({actors,tick:20,budget:20}).status,"critical_overload");
});
