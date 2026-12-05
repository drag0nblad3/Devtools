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
 // Repeated moving support exchange. Each step retains two usable wall grips.
 for(let i=0;i<60;i++){const next={id:"new"+i,position:[0,2+i*.025,0],maxForce:40,directions,confirmed:true};const r=planContactStep({feedback:{...feedback,center:[.3,1+i*.025,0],targetCenter:[.3,1+i*.025,0]},contacts,acquire:[next],release:[{id:contacts[0].id}]});assert.equal(r.status,"complete");const all=[...contacts,next];contacts=all.filter(c=>r.contacts.includes(c.id));assert.ok(contacts.length>=2);assert.ok(r.loads.length===contacts.length)}
});

test("pose guard refuses observed intersection before publishing",async()=>{
 const {guardGarmentPose}=await import("../lib/guarded-garment-pose.mjs");
 const rest=[[0,0,0],[2,0,0],[0,2,0],[.2,.2,1],[.4,.2,1],[.2,.4,1]],faces=[[0,1,2],[3,4,5]];
 const candidate=rest.map((p,i)=>i<3?p:[p[0],p[1],-1]);
 const r=guardGarmentPose({rest,safe:rest,candidate,faces,steps:4});
 assert.equal(r.status,"limited");assert.equal(r.fraction,.25);assert.equal(r.reason,"contact");
 assert.equal(guardGarmentPose({rest,safe:rest,candidate:rest,faces}).status,"complete");
});
