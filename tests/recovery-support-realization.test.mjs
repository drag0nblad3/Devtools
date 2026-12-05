import test from "node:test";
import assert from "node:assert/strict";
import {discoverRecoverySupports} from "../lib/recovery-support-realization.mjs";
test("rise discovery binds actual observed supports, IK and conservative sweep evidence",()=>{
 const limbs=[{id:"left",currentOrigin:[-.3,.6,0],currentJoint:[-.3,.3,.1],currentEnd:[-.3,0,0],radius:.04,eligible:["left","hidden"]},{id:"right",currentOrigin:[.3,.6,0],currentJoint:[.3,.3,.1],currentEnd:[.3,0,0],radius:.04,eligible:["right"]}];
 const anchors=[{id:"left",position:[-.3,0,0],maxForce:30,directions:[[0,1,0]],confirmed:true},{id:"right",position:[.3,0,0],maxForce:30,directions:[[0,1,0]],confirmed:true},{id:"hidden",position:[-.3,0,0],maxForce:30,directions:[[0,1,0]],confirmed:false}];
 const frames=[.6,.7].map(y=>({center:[0,y,0],chains:[-.3,.3].map((x,i)=>({id:i?"right":"left",origin:[x,y,0],restJoint:[x,y-.4,0],restEnd:[x,y-.8,0],pole:[x,y-.4,1]}))}));
 const req={limbs,anchors,frames,obstacles:[],feedback:{mass:2,tolerance:.02}};
 const r=discoverRecoverySupports(req);assert.equal(r.status,"selected");assert.equal(r.frames.length,2);assert.deepEqual(r.assignment.map(a=>a.anchor),["left","right"]);
 assert.equal(discoverRecoverySupports({...req,anchors:anchors.map(a=>({...a,confirmed:false}))}).status,"unavailable");
 assert.equal(discoverRecoverySupports({...req,obstacles:[{id:"wall",min:[-.4,.2,-.1],max:[-.2,.5,1]}]}).status,"unavailable");
 assert.equal(discoverRecoverySupports({...req,maxChecks:0}).status,"budget");
});
