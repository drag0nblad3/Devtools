import {test} from "node:test";
import assert from "node:assert/strict";
import {additiveAnimationPose} from "../lib/animation-additive.mjs";
import {sampleActionFeedback} from "../lib/action-feedback.mjs";
import {surfaceDecal} from "../lib/surface-decal.mjs";
import {particleEmission} from "../lib/particle-emission.mjs";
import {VisualTransition} from "../lib/visual-transition.mjs";
import {buildUINavigation,auditUINavigation} from "../lib/ui-navigation-graph.mjs";
import {runUIInteraction} from "../lib/ui-interaction-regression.mjs";
import {InputOwnership,GestureTracker} from "../lib/input-ownership.mjs";
import {planAssetBuild} from "../lib/asset-build-plan.mjs";
const near=(a,b=0)=>assert.ok(Math.abs(a-b)<1e-9,a+" != "+b);
const bone=(id,x=0,rotation=[0,0,0,1],scale=[1,1,1])=>({id,translation:[x,0,0],rotation,scale});
test("additive pose uses relative reference rotation, translation and scale with partial mask",()=>{
 const base=[bone("root",3),bone("arm",5)],reference=[bone("arm",2)],sample=[bone("arm",6,[0,0,1,0],[4,1,1])];
 const r=additiveAnimationPose({base,reference,sample,weight:.5});
 assert.deepEqual(r.bones[0],base[0]);near(r.bones[1].translation[0],7);near(r.bones[1].scale[0],2);near(r.bones[1].rotation[2],Math.SQRT1_2);near(r.bones[1].rotation[3],Math.SQRT1_2);
 const masked=additiveAnimationPose({base,reference,sample,mask:{root:1}});assert.deepEqual(masked.bones,base);
 assert.equal(additiveAnimationPose({base,reference,sample,maxBones:1}).status,"budget");
});
test("action feedback is deterministic, bounded and returns to resting pose",()=>{
 const options={duration:.4,direction:[2,0,0],distance:.2,seed:17};
 const a=sampleActionFeedback({...options,age:.1});assert.deepEqual(a,sampleActionFeedback({...options,age:.1}));assert.ok(a.translation[0]<0&&a.translation[0]>=-.2);near(a.translation[1]);assert.ok(a.flash<1);
 const end=sampleActionFeedback({...options,age:1});assert.equal(end.finished,true);end.translation.forEach(x=>near(x));near(end.flash);near(end.rotation);near(end.shake);
});
test("decal geometry is perpendicular to the surface normal even with parallel heading",()=>{
 const r=surfaceDecal({point:[2,3,4],normal:[0,2,0],heading:[0,1,0],width:2,height:4,offset:.1,angle:.5});
 for(const c of r.corners)near(c[1],3.1);near(Math.hypot(...r.tangent),1);near(Math.hypot(...r.bitangent),1);near(r.tangent.reduce((s,v,i)=>s+v*r.bitangent[i],0));near(Math.hypot(...r.corners[1].map((v,i)=>v-r.corners[0][i])),2);
});
test("seeded emission stays within requested cone and preserves opening origin",()=>{
 const opts={origin:[3,4,5],direction:[0,1,0],cone:Math.PI/6,count:128,seed:12,speed:[2,4]};
 const r=particleEmission(opts);assert.deepEqual(r,particleEmission(opts));for(const p of r.particles){const speed=Math.hypot(...p.velocity);assert.ok(speed>=2-1e-9&&speed<=4+1e-9);assert.ok(p.velocity[1]/speed>=Math.cos(opts.cone)-1e-9);assert.deepEqual(p.origin,opts.origin)}
 assert.equal(particleEmission({...opts,maxParticles:4}).status,"budget");
});
test("visual transitions retarget from current sample without discontinuity",()=>{
 const a=new VisualTransition({opacity:0,scale:1});a.retarget({now:0,values:{opacity:1,scale:2},duration:2,ease:"linear"});const midpoint=a.sample(1);near(midpoint.values.opacity,.5);near(midpoint.values.scale,1.5);
 assert.deepEqual(a.retarget({now:1,values:{opacity:0},duration:1}).values,midpoint.values);near(a.sample(2).values.opacity);near(a.sample(2).values.scale,2);assert.throws(()=>a.sample(1));
});
test("directional navigation excludes hidden, disabled and other-scope controls",()=>{
 const ctrl=(id,x,y,scope="menu",extra={})=>({id,x,y,scope,width:20,height:20,...extra});
 const r=buildUINavigation({scope:"menu",controls:[ctrl("a",0,0),ctrl("b",40,0),ctrl("c",0,40),ctrl("hidden",20,0,"menu",{visible:false}),ctrl("world",20,0,"battle"),ctrl("disabled",0,20,"menu",{enabled:false})]});
 const a=r.nodes.find(n=>n.id==="a");assert.equal(a.links.right,"b");assert.equal(a.links.down,"c");assert.equal(a.links.left,null);assert.deepEqual(auditUINavigation({nodes:r.nodes,entry:"a"}).unreachable,[]);
 assert.equal(buildUINavigation({scope:"menu",controls:[ctrl("a",0,0),ctrl("b",40,0)],maxChecks:1}).status,"budget");
});
test("interaction fixture exercises real modal generation and gesture cancellation",()=>{
 const adapter={create:()=>({owner:new InputOwnership(),gesture:new GestureTracker(),now:0,taps:0}),dispatch:(s,event)=>{
  s.now+=10;
  if(event.kind==="down")s.gesture.down(0,[10,10],s.now);
  if(event.kind==="open"){s.owner.push("menu");s.gesture.sync(s.owner.generation,s.now)}
  if(event.kind==="up"){const gestures=s.gesture.up(0,[10,10],s.now);s.taps+=gestures.filter(g=>g.kind==="tap").length}
  if(event.kind==="back"){s.owner.back();s.gesture.sync(s.owner.generation,s.now)}
  return s;
 },observe:s=>({owner:s.owner.owner,taps:s.taps})};
 const script=[{kind:"down"},{kind:"open",expect:{owner:"menu"}},{kind:"up",expect:{taps:0}},{kind:"back",expect:{owner:null}},{kind:"down"},{kind:"up",expect:{taps:1}}];
 const result=runUIInteraction({adapter,script,maxTrace:2});assert.equal(result.status,"complete");assert.equal(result.trace.length,2);
 const fail=runUIInteraction({adapter,script:[{kind:"down",expect:{taps:1}}]});assert.equal(fail.status,"failed");assert.equal(fail.key,"taps");
});
test("asset build invalidates transitive dependents and keeps unrelated output",()=>{
 const jobs=[{id:"source",inputRevision:"2",toolRevision:"1"},{id:"mesh",inputRevision:"1",toolRevision:"1",dependencies:["source"]},{id:"bundle",inputRevision:"1",toolRevision:"1",dependencies:["mesh"]},{id:"audio",inputRevision:"1",toolRevision:"1"}];
 const previous=jobs.map(j=>({...j,inputRevision:"1",dependencies:j.dependencies??[],outputPresent:true}));
 const r=planAssetBuild({jobs,previous});assert.deepEqual(r.build.map(x=>x.id),["source","mesh","bundle"]);assert.deepEqual(r.reuse,["audio"]);assert.deepEqual(r.build[1].reasons,["upstream_changed"]);assert.deepEqual(r,planAssetBuild({jobs:[...jobs].reverse(),previous:[...previous].reverse()}));
 assert.equal(planAssetBuild({jobs:[{id:"a",inputRevision:"1",toolRevision:"1",dependencies:["b"]},{id:"b",inputRevision:"1",toolRevision:"1",dependencies:["a"]}]}).status,"cycle");
});
