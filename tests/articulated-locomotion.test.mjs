import test from "node:test";
import assert from "node:assert/strict";
import {limitJointContactLoads} from "../lib/joint-contact-limits.mjs";
import {auditJointContactLoads} from "../lib/joint-contact-limits.mjs";
import {advanceLocomotionRecovery} from "../lib/locomotion-recovery.mjs";
import {planHingeTorque} from "../lib/hinge-torque-control.mjs";
import {planArticulatedContactStep} from "../lib/articulated-contact-step.mjs";
import {contactFrictionRays} from "../lib/contact-wrench-support.mjs";
function verify(){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const c={id:"foot",position:[1,0,0],directions:[[0,1,0]],maxForce:100},j={id:"knee",position:[0,0,0],axis:[0,0,1],maxTorque:12,reserve:2,contacts:["foot"]};
 assert(limitJointContactLoads({contacts:[c],joints:[j]}).contacts[0].maxForce===10,"cap");
 assert(!auditJointContactLoads({loads:[{id:"foot",position:c.position,force:[0,11,0]}],joints:[j]}).ok,"overload");
 const cfg={fallTilt:.8,uprightTilt:.2,downSpeed:.2,downAngularSpeed:.2,settleTime:.2,riseTime:.3,riseTimeout:2};
 let s={mode:"walking",stableTime:0,elapsed:0,revision:0},o={tilt:1,speed:2,angularSpeed:1,request:"walk",support:false,grounded:false,riseClear:false,risePoseReached:false,climbAuthorized:false};
 const step=()=>{s=advanceLocomotionRecovery({state:s,observation:o,dt:.1,config:cfg}).state;return s.mode};
 assert(step()==="falling","fall");o={...o,speed:0,angularSpeed:0,grounded:true};step();assert(step()==="down","settle");o={...o,support:true,riseClear:true};step();assert(step()==="rising","rise");o={...o,tilt:.1,risePoseReached:true};step();step();assert(step()==="walking","recovered");
 assert(planHingeTorque({angle:0,relativeSpeed:0,target:2,min:-1,max:1,maxTorque:3,kp:10,kd:1}).torque===3,"torque cap");
 assert(planHingeTorque({angle:1.1,relativeSpeed:1,target:2,min:-1,max:1,maxTorque:3,kp:10,kd:1}).torque<0,"limit return");
}
test("joint limits, fall recovery and bounded torque",verify);
test("articulated stance respects joint limits and reach",()=>{
 const directions=contactFrictionRays({normal:[0,1,0],friction:.5});
 const contacts=[{id:"left",position:[-.3,0,0],directions,maxForce:100},{id:"right",position:[.3,0,0],directions,maxForce:100}];
 const limbs=contacts.map(c=>({id:c.id,contact:c.id,origin:[c.position[0],.8,0],restJoint:[c.position[0],.3,0],restEnd:[c.position[0],-.2,0],pole:[c.position[0],.3,1]}));
 const joints=contacts.map(c=>({id:c.id,position:[c.position[0],.4,.1],axis:[1,0,0],maxTorque:20,reserve:2,contacts:[c.id]}));
 const feedback={center:[0,.8,0],velocity:[0,0,0],targetCenter:[0,.8,0],mass:2,tolerance:.05};
 const r=planArticulatedContactStep({feedback,contacts,limbs,joints});
 assert.equal(r.status,"complete");assert.equal(r.poses.length,2);assert.ok(r.jointAudit.every(j=>j.ok));assert.ok(r.poses.every(p=>p.error<.001));
 const weak=planArticulatedContactStep({feedback,contacts,limbs,joints:joints.map(j=>({...j,maxTorque:2}))});
 assert.notEqual(weak.status,"complete");
 const far=planArticulatedContactStep({feedback,contacts,limbs:limbs.map(l=>({...l,origin:[0,5,0],restJoint:[0,4.5,0],restEnd:[0,4,0]})),joints});
 assert.equal(far.status,"unreachable");
});

test("closed-loop centroidal walking and climbing exchange real support loads",async()=>{
 const {runArticulatedContactCourse}=await import("../examples/articulated-contact-course.mjs");
 for(const mode of ["walk","climb"]){
  const r=runArticulatedContactCourse({mode,cycles:2});
  assert.equal(r.releases,12);assert.equal(r.acquisitions,12);
  assert.ok(Math.hypot(...r.center.map((x,i)=>x-r.goal[i]))<.08,JSON.stringify(r));
  assert.ok(Math.abs(r.angle)<.08);assert.ok(r.maxTilt<.3);assert.ok(r.peakTorque<=70.0001);
  assert.ok(Math.hypot(...r.velocity)<.15);
 }
});

import {planRecoverySequence} from "../lib/recovery-pose-sequence.mjs";
function verifySequence(){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const profile={id:"rise",stages:[{id:"brace",requires:["hand"],hold:.2,timeout:1,angleTolerance:.05,speedTolerance:.1,targets:[{id:"hip",angle:.5,torque:4,kp:5,kd:.5}]},{id:"stand",requires:["foot"],hold:.2,timeout:1,angleTolerance:.05,speedTolerance:.1,targets:[{id:"hip",angle:0,torque:4,kp:5,kd:.5}]}]};
 let state={profile:"rise",stage:0,elapsed:0,stable:0},observations=[{id:"hip",angle:1,speed:0,min:-1.2,max:1.2,maxTorque:5}];
 const step=(support,clear=true)=>{const r=planRecoverySequence({profile,state,observations,support,clear,dt:.1});state=r.state;return r};
 assert(step([],true).status==="blocked","support gate");
 assert(step(["hand"]).status==="driving","drive");
 observations[0].angle=.5;observations[0].speed=1;
 assert(step(["hand"]).status==="driving","velocity gate");
 observations[0].speed=0;step(["hand"]);assert(step(["hand"]).status==="advanced","measured brace");
 assert(step(["hand"]).status==="blocked","new support required");
 observations[0].angle=0;step(["foot"]);assert(step(["foot"]).status==="complete","measured stand");
}
test("get-up stages require actual pose, speed and support",verifySequence);
