import {test} from "node:test";
import assert from "node:assert/strict";
import {sampleWeaponMotion} from "../lib/weapon-motion.mjs";
import {sampleProjectile} from "../lib/projectile-presentation.mjs";
import {planActionCues,crossActionCues} from "../lib/action-cue-plan.mjs";
import {VisualQualityPolicy} from "../lib/visual-quality-policy.mjs";
import {layoutFloatingLabels} from "../lib/floating-label-layout.mjs";
import {selectionRing} from "../lib/selection-ring.mjs";
const near=(a,b=0)=>assert.ok(Math.abs(a-b)<1e-8,a+" != "+b);
test("weapon motion has continuous phases, fixed radius and returns to rest",()=>{
 const args={pivot:[1,2,3],offset:[2,0,0],axis:[0,0,1],windup:1,strike:1,recovery:1,startAngle:-Math.PI/2,finishAngle:Math.PI/2};
 const w=sampleWeaponMotion({...args,age:1});assert.equal(w.phase,"strike");near(w.position[0],1);near(w.position[1],0);
 for(let age=0;age<=3;age+=.05){const r=sampleWeaponMotion({...args,age});near(Math.hypot(...r.position.map((v,i)=>v-args.pivot[i])),2)}
 assert.deepEqual(sampleWeaponMotion({...args,age:4}).position,[3,2,3]);
});
test("projectile presentation hits exact committed endpoints and arc peak",()=>{
 const args={from:[0,0,0],to:[4,0,0],arc:[0,2,0],duration:2};
 assert.deepEqual(sampleProjectile({...args,age:0}).position,args.from);
 assert.deepEqual(sampleProjectile({...args,age:1}).position,[2,2,0]);
 assert.deepEqual(sampleProjectile({...args,age:5}).position,args.to);
 assert.equal(sampleProjectile({...args,age:5}).finished,true);
});
test("parallel cue plan handles outcomes and boundary crossings exactly once",()=>{
 const templates=[{id:"swing",channel:"motion",anchor:"start",offset:0,duration:1},{id:"hit",channel:"particles",anchor:"impact",offset:0,duration:.5,outcomes:["hit"]},{id:"sound",channel:"audio",anchor:"impact",offset:0,duration:0,required:true},{id:"miss",channel:"text",anchor:"impact",offset:0,duration:1,outcomes:["miss"]}];
 const p=planActionCues({receipt:{id:"a1",outcome:"hit",impactAt:.5},templates});assert.equal(p.status,"complete");assert.deepEqual(p.cues.map(c=>c.id),["swing","sound","hit"]);
 const first=crossActionCues({plan:p,from:null,to:.5}),second=crossActionCues({plan:p,from:.5,to:1});assert.equal(first.events.length+second.events.length,6);assert.ok(second.events.every(e=>e.time>.5));assert.equal(crossActionCues({plan:p,from:null,to:1,maxEvents:1}).status,"budget");
 assert.equal(planActionCues({receipt:{id:"a1",outcome:"hit",impactAt:.5},templates,maxCues:1}).status,"budget");
});
test("quality advice requires sustained pressure, headroom and cooldown",()=>{
 const p=new VisualQualityPolicy({levels:["low","high"],targetMs:16,downFrames:2,upFrames:3,cooldownFrames:1});assert.equal(p.observe(20).status,"stable");assert.equal(p.observe(10).status,"stable");p.observe(20);assert.equal(p.observe(20).level,"low");assert.equal(p.observe(5).status,"cooldown");p.observe(5);p.observe(5);assert.equal(p.observe(5).level,"high");
});
test("floating labels preserve priority and avoid overlaps within viewport",()=>{
 const labels=[{id:"minor",x:50,y:80,width:30,height:20},{id:"critical",x:50,y:80,width:30,height:20,priority:2},{id:"heal",x:50,y:80,width:30,height:20,priority:1}];
 const r=layoutFloatingLabels({viewport:{x:0,y:0,width:100,height:100},labels,lanes:2,gap:2});assert.deepEqual(r.placed.map(x=>x.id),["critical","heal"]);assert.deepEqual(r.hidden,["minor"]);assert.ok(r.placed[1].y+r.placed[1].height<r.placed[0].y);assert.equal(layoutFloatingLabels({viewport:{x:0,y:0,width:100,height:100},labels,maxChecks:0}).status,"budget");
});
test("selection ring has bounded tessellation, tangent plane and intended radii",()=>{
 const r=selectionRing({center:[1,2,3],normal:[0,0,2],radius:2,width:.4,segments:8,sweep:Math.PI});assert.equal(r.vertices.length,18);assert.equal(r.indices.length,48);
 for(let i=0;i<r.vertices.length;i++){const v=r.vertices[i];near(v[2],3);near(Math.hypot(v[0]-1,v[1]-2),i%2?2.2:1.8)}
 assert.equal(selectionRing({segments:10,maxSegments:5}).status,"budget");
});
