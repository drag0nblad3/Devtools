import {test} from "node:test";
import assert from "node:assert/strict";
import {layerAnimationPoses} from "../lib/animation-layers.mjs";
import {animationMarkers} from "../lib/animation-markers.mjs";
import {sampleCameraTrack,avoidCameraObstruction} from "../lib/camera-shot-track.mjs";
import {admitVisualEffects} from "../lib/effect-admission.mjs";
import {placeAnchoredOverlay} from "../lib/anchored-overlay-layout.mjs";
import {NotificationCenter} from "../lib/notification-center.mjs";
import {chooseAudioVariant} from "../lib/audio-event-variants.mjs";
import {spatialAudioMix} from "../lib/spatial-audio-mix.mjs";
import {pairwiseTestPlan} from "../lib/pairwise-test-plan.mjs";
import {diffContentSnapshots} from "../lib/content-snapshot-diff.mjs";
const bone=(id,x)=>({id,translation:[x,0,0],rotation:[0,0,0,1],scale:[1,1,1]});
test("masked ordered animation layers preserve unmasked bones",()=>{
 const base=[bone("root",0),bone("arm",0)],r=layerAnimationPoses({base,layers:[{id:"walk",pose:[bone("root",4),bone("arm",2)],weight:.5},{id:"attack",pose:[bone("root",100),bone("arm",9)],weight:1,mask:{arm:.5}}]});
 assert.deepEqual(r.bones.map(b=>b.translation[0]),[2,5]);assert.equal(base[0].translation[0],0);assert.equal(layerAnimationPoses({base,layers:[],maxBones:1}).status,"budget");
});
test("loop markers cross boundaries once and reject unbounded bursts",()=>{
 const markers=[{id:"start",time:0},{id:"hit",time:.5},{id:"end",time:1}];
 const a=animationMarkers({duration:1,markers,from:0,to:1,loop:true}),b=animationMarkers({duration:1,markers,from:1,to:1.5,loop:true});
 assert.deepEqual(a.events.map(e=>e.id),["hit","end","start"]);assert.deepEqual(b.events.map(e=>e.id),["hit"]);assert.equal(animationMarkers({duration:1,markers,from:0,to:20,loop:true,maxEvents:4}).status,"budget");
});
test("camera track supports cuts, smooth motion and immediate collision contraction",()=>{
 const shots=[{time:0,position:[0,0,4],target:[0,0,0],fov:60,ease:"smooth"},{time:2,position:[4,0,4],target:[0,0,0],fov:80,ease:"cut"},{time:4,position:[8,0,4],target:[0,0,0],fov:90}];
 assert.deepEqual(sampleCameraTrack({shots,time:1}).position,[2,0,4]);assert.deepEqual(sampleCameraTrack({shots,time:3}).position,[4,0,4]);
 const a=avoidCameraObstruction({target:[0,0,0],desired:[0,0,10],previousDistance:10,hitDistance:4,padding:1});assert.equal(a.distance,3);assert.equal(avoidCameraObstruction({target:[0,0,0],desired:[0,0,10],previousDistance:3,recovery:.5}).distance,6.5);
});
test("effects share a weighted budget, required cues displace optional particles",()=>{
 const r=admitVisualEffects({now:3,capacity:5,active:[{id:"old",cost:3,expires:4},{id:"expired",cost:1,expires:2}],requests:[{id:"hit",cost:4,expires:5,required:true},{id:"dust",cost:1,expires:5}]});
 assert.deepEqual(r.spawn,["hit","dust"]);assert.deepEqual(r.evict,["old"]);assert.deepEqual(r.expired,["expired"]);assert.equal(r.used,5);
 assert.equal(admitVisualEffects({now:0,capacity:1,requests:[{id:"cue",cost:2,expires:1,required:true}]}).status,"required_overflow");
});
test("overlays avoid screen edges and occupied areas",()=>{
 const viewport={x:10,y:20,width:100,height:100},anchor={x:50,y:100,width:10,height:10},r=placeAnchoredOverlay({viewport,anchor,size:{width:40,height:30}});
 assert.equal(r.side,"top");assert.equal(r.covered,0);assert.ok(r.box.y>=20);assert.equal(placeAnchoredOverlay({viewport,anchor,size:{width:200,height:200}}).clipped,true);
 const a=placeAnchoredOverlay({viewport,anchor:{x:50,y:60,width:10,height:10},size:{width:20,height:20},obstacles:[{x:40,y:78,width:40,height:30}]});assert.ok(a.side!=="bottom");
});
test("notifications aggregate repeated events and protect high-priority cues",()=>{
 const n=new NotificationCenter({capacity:2,mergeWindow:1});const first=n.publish({now:0,key:"damage",text:"Damage",amount:2,priority:2});assert.equal(n.publish({now:.5,key:"damage",text:"Damage",amount:3}).status,"merged");
 n.publish({now:.6,key:"loot",text:"Loot",priority:1});assert.equal(n.publish({now:.7,key:"noise",text:"Noise",priority:0}).status,"rejected");
 const v=n.visible({now:1});assert.equal(v[0].amount,5);assert.equal(v[0].count,2);assert.equal(v[0].id,first.id);assert.equal(n.visible({now:5}).length,0);
});
test("audio variation avoids recent samples with deterministic fallback",()=>{
 const variants=[{id:"a",weight:1},{id:"b",weight:2},{id:"c",weight:1}],rng=()=>.5;
 const a=chooseAudioVariant({variants,history:["a","b"],rng});assert.equal(a.id,"c");assert.equal(a.pitch,1);assert.equal(chooseAudioVariant({variants,history:["a","b","c"],avoidRecent:3,rng}).repeatFallback,true);
});
test("audio attenuation, stereo pan and obstruction are bounded",()=>{
 const args={listener:[0,0,0],right:[1,0,0],source:[5,0,0],near:0,far:10},a=spatialAudioMix(args),b=spatialAudioMix({...args,occlusion:1});
 assert.equal(a.pan,1);assert.equal(a.left,0);assert.equal(a.gain,.25);assert.ok(b.gain<a.gain&&b.lowpass<a.lowpass);assert.equal(spatialAudioMix({...args,source:[100,0,0]}).gain,0);
});
test("pairwise plans cover every feasible value pair with fewer cases",()=>{
 const dimensions=[{id:"device",values:["phone","desktop"]},{id:"quality",values:["low","high"]},{id:"input",values:["touch","mouse"]},{id:"mode",values:["battle","menu"]}],valid=c=>!(c.device==="desktop"&&c.input==="touch");
 const r=pairwiseTestPlan({dimensions,valid});assert.equal(r.status,"complete");assert.equal(r.uncovered,0);assert.ok(r.cases.length<r.legal);assert.ok(r.cases.every(valid));
 const all=[];for(const device of dimensions[0].values)for(const quality of dimensions[1].values)for(const input of dimensions[2].values)for(const mode of dimensions[3].values){const c={device,quality,input,mode};if(valid(c))all.push(c)}
 for(const c of all)for(let i=0;i<dimensions.length;i++)for(let j=i+1;j<dimensions.length;j++){const a=dimensions[i].id,b=dimensions[j].id;assert.ok(r.cases.some(x=>x[a]===c[a]&&x[b]===c[b]))}
});
test("content diffs ignore field order and retain changed field names",()=>{
 const before={groups:[{type:"item",records:[{id:"a",stats:{x:1,y:2}},{id:"b",cost:3},{id:"c",cost:4}]}]},after={groups:[{type:"item",records:[{id:"a",stats:{y:2,x:1}},{id:"b",cost:5},{id:"d",cost:4}]}]};
 const r=diffContentSnapshots({before,after,maxChanges:1});assert.deepEqual(r.counts,{added:1,removed:1,modified:1,unchanged:1});assert.deepEqual(r.changes[0].fields,["cost"]);assert.equal(r.omitted,2);
});
