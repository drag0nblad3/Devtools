import test from "node:test";
import assert from "node:assert/strict";
import {auditTriangleContacts} from "../lib/garment-self-contact.mjs";
import {createSampleCueMixer} from "../lib/sample-cue-mixer.mjs";
import {planContactStep} from "../lib/contact-step-controller.mjs";
import {contactFrictionRays} from "../lib/contact-wrench-support.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const vertices=[[0,0,0],[2,0,0],[0,2,0],[.5,.5,-1],[.5,.5,1],[1,.5,0],[4,0,0],[6,0,0],[4,2,0],[.2,.2,0],[.4,.2,0],[.2,.4,0]];
 const r=auditTriangleContacts({vertices,faces:[[0,1,2],[3,4,5],[6,7,8],[9,10,11]]});eq(r.hits,[[0,3],[0,1]]);
 eq(auditTriangleContacts({vertices,faces:[[0,1,2],[0,9,10]]}).hits,[]);
 eq(auditTriangleContacts({vertices,faces:[[0,1,2],[3,4,5]],maxChecks:0}).status,"budget");
 const config={cues:[{id:"a",samples:new Float32Array([.25])},{id:"b",samples:new Float32Array([.5])}],initial:"a",sampleRate:8000};
 const make=()=>{const m=createSampleCueMixer(config);eq(m.schedule({cue:"b",frame:3,fadeFrames:2}).status,"scheduled");return m};
 const a=make(),b=make(),out=a.render(8).samples;eq([...out],[...b.render(2).samples,...b.render(1).samples,...b.render(5).samples]);eq(out[2],.25);eq(out[3],.25);eq(out[5],.5);eq(a.schedule({cue:"a",frame:7,fadeFrames:0}).status,"late");
}
test("triangle intersections and sample mixer block invariance",verify);
test("alternating authorized climbing grips never release unsupported load",()=>{
 const directions=contactFrictionRays({normal:[1,0,0],friction:1,grip:true});
 let contacts=[{id:"left",position:[0,0,0],maxForce:40,directions},{id:"right",position:[0,2,0],maxForce:40,directions}];
 const feedback={center:[.3,1,0],velocity:[0,0,0],targetCenter:[.3,1,0],mass:2,tolerance:.05};
 const no=planContactStep({feedback,contacts,release:[{id:"left"},{id:"right"}]});assert.equal(no.status,"complete");assert.ok(no.contacts.length>0);assert.ok(no.deferred.length>0);
 const absent=planContactStep({feedback,contacts:[],acquire:[{...contacts[0],confirmed:false}]});assert.equal(absent.status,"unresolved");
 // Replace alternate grips by a nearby confirmed grip, shifting the center
 // with the midpoint. Unlike the earlier fixture, never stack failed releases.
 contacts=contacts.map(c=>({...c,maxForce:100}));
 for(let i=0;i<60;i++){
  const index=i%2,old=contacts[index],next={...old,id:"new"+i,position:[0,old.position[1]+.025,0],confirmed:true};
  const center=[.3,(contacts[1-index].position[1]+next.position[1])/2,0];
  const r=planContactStep({feedback:{...feedback,center,targetCenter:center,tolerance:.1},contacts,acquire:[next],release:[{id:old.id}]});
  assert.equal(r.status,"complete");assert.deepEqual(r.admitted,[old.id]);assert.equal(r.contacts.length,2);assert.equal(r.loads.length,2);contacts[index]=next;
 }
 const full=Array.from({length:32},(_,i)=>({...contacts[0],id:"c"+i}));
 assert.equal(planContactStep({feedback,contacts:full,acquire:[{...contacts[0],id:"overflow",confirmed:true}]}).status,"capacity");
});

test("pose guard refuses observed intersection before publishing",async()=>{
 const {guardGarmentPose}=await import("../lib/guarded-garment-pose.mjs");
 const rest=[[0,0,0],[2,0,0],[0,2,0],[.2,.2,1],[.4,.2,1],[.2,.4,1]],faces=[[0,1,2],[3,4,5]];
 const candidate=rest.map((p,i)=>i<3?p:[p[0],p[1],-1]);
 const r=guardGarmentPose({rest,safe:rest,candidate,faces,steps:4});
 assert.equal(r.status,"limited");assert.equal(r.fraction,.25);assert.equal(r.reason,"contact");
 assert.equal(guardGarmentPose({rest,safe:rest,candidate:rest,faces}).status,"complete");
});
