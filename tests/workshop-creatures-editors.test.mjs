import {test} from "node:test";
import assert from "node:assert/strict";
import {generateCreatureBodyPlan} from "../lib/creature-body-plan.mjs";
import {deformSkin} from "../lib/skin-deformation.mjs";
import {sampleGaitCycle} from "../lib/gait-cycle.mjs";
import {auditMeshDeformation} from "../lib/mesh-deformation-audit.mjs";
import {editGraphEdges} from "../lib/graph-edit-transactions.mjs";
import {planTerrainBrush,applyTerrainPatch} from "../lib/terrain-brush.mjs";
import {searchCompetitivePolicies} from "../lib/competitive-policy-search.mjs";
import {generateCharacterHistory} from "../lib/character-history.mjs";
import {auditMeshTopology} from "../lib/asset-topology-audit.mjs";
import {crossfadeAudioLoop} from "../lib/audio-loop-crossfade.mjs";
import {synthesizeSoundVariants} from "../lib/procedural-sound-variants.mjs";
import {encodePCM16Wave} from "../lib/pcm-wave-export.mjs";
import {generateWorkshopCreature} from "../examples/workshop-creature.mjs";
import {runWorkshopCompetition} from "../examples/workshop-competition.mjs";
test("radial body plan preserves symmetry and parent-first bones",()=>{
 const args={rings:[{id:"leg",count:4,radius:1,height:0,segments:[{length:1,slope:0,radius:.1},{length:1,slope:-1,radius:.1}]}],seed:17,variation:.1};
 const p=generateCreatureBodyPlan(args);assert.deepEqual(p,generateCreatureBodyPlan(args));assert.equal(p.bones.length,9);assert.equal(p.limbs.length,4);
 assert.ok(Math.abs(p.limbs[0].points[2][0]+p.limbs[2].points[2][0])<1e-12);assert.equal(generateCreatureBodyPlan({...args,maxBones:8}).status,"budget");
});
test("CPU skinning blends pose times inverse bind with normalized influence",()=>{
 const m=x=>[1,0,0,0,0,1,0,0,0,0,1,0,x,0,0,1];
 const a={positions:[[1,0,0]],influences:[[{bone:"a",weight:1},{bone:"b",weight:1}]],joints:[{id:"a",pose:m(3),inverseBind:m(-1)},{id:"b",pose:m(0),inverseBind:m(0)}]};
 assert.deepEqual(deformSkin(a).positions,[[2,0,0]]);assert.equal(deformSkin({...a,maxChecks:1}).status,"budget");
});
test("gait cycle wraps and alternating phases maintain support",()=>{
 const limbs=Array.from({length:6},(_,i)=>({id:String(i),rest:[i,0,0],offset:i%2*.5})),args={limbs,phase:0,stride:1,lift:.2,stance:.6};assert.deepEqual(sampleGaitCycle(args),sampleGaitCycle({...args,phase:1}));
 for(let i=0;i<40;i++)assert.ok(sampleGaitCycle({...args,phase:i/40}).support>=3);
});
const rest=[[0,0,0],[1,0,0],[0,1,0]],indices=[[0,1,2]];
test("deformation audit identifies collapse and overstretch",()=>{
 const a=auditMeshDeformation({rest,posed:rest,indices});assert.equal(a.ok,true);const b=auditMeshDeformation({rest,posed:[[0,0,0],[5,0,0],[0,0,0]],indices});assert.equal(b.ok,false);assert.equal(b.issues[0].areaRatio,0);assert.equal(b.issues[0].maxEdgeRatio,5);
});
test("graph transaction rejects cycles without publishing partial edits",()=>{
 const nodes=["a","b","c"].map(id=>({id,ports:[{id:"in",type:"number",direction:"in",capacity:1},{id:"out",type:"number",direction:"out",capacity:2}]})),edge=(id,from,to)=>({id,from,to,output:"out",input:"in"}),args={nodes,edges:[edge("ab","a","b")],revision:1,expected:1};
 const r=editGraphEdges({...args,changes:[{id:"1",kind:"add",edge:edge("bc","b","c")},{id:"2",kind:"add",edge:edge("ca","c","a")}]});assert.equal(r.status,"cycle");assert.equal(r.edges.length,1);assert.equal(r.revision,1);
 const ok=editGraphEdges({...args,changes:[{id:"1",kind:"add",edge:edge("bc","b","c")}]});assert.equal(ok.status,"committed");assert.equal(ok.revision,2);assert.equal(ok.edges.length,2);
 assert.equal(editGraphEdges({...args,maxChecks:0,changes:[]}).status,"budget");
});
test("terrain brush and reverse patch are atomic on conflicts",()=>{
 const heights=new Int32Array(25),a=planTerrainBrush({width:5,height:5,heights,x:2,y:2,radius:1,delta:4});assert.equal(a.patch.length,5);assert.equal(applyTerrainPatch({heights,patch:a.patch}).status,"committed");assert.equal(heights[12],4);heights[12]=9;assert.equal(applyTerrainPatch({heights,patch:a.patch,reverse:true}).status,"conflict");assert.equal(heights[7],2);heights[12]=4;assert.equal(applyTerrainPatch({heights,patch:a.patch,reverse:true}).status,"committed");assert.ok(heights.every(x=>x===0));
});
test("competitive search archives best responses and preserves holdout isolation",()=>{
 const args={attackers:["a","b"],defenders:["x","y"],initialAttacker:"a",initialDefender:"x",trainSeeds:[1],holdoutSeeds:[2],rounds:3,evaluate:({attacker,defender,seed})=>seed===2?0:attacker==="b"?.8:defender==="x"?.7:.1};
 const r=searchCompetitivePolicies(args);assert.equal(r.status,"complete");assert.equal(r.attacker.id,"b");assert.equal(r.defender.id,"y");assert.equal(r.holdoutAttackerScore,0);assert.ok(r.attackArchive.includes("a")&&r.attackArchive.includes("b"));assert.equal(searchCompetitivePolicies({...args,maxTrials:0}).status,"budget");
});
test("character histories share event IDs and exclude unavailable people",()=>{
 const args={people:[{id:"a",location:"town",born:0,died:null,traits:["craft"]},{id:"b",location:"town",born:1,died:20,traits:["craft"]},{id:"c",location:"town",born:8,died:null,traits:["craft"]}],templates:[{id:"guild",kind:"meeting",location:"town",minimumAge:5,participants:2,requires:["craft"],weight:1}],periods:[5,6],seed:17};const r=generateCharacterHistory(args);assert.equal(r.events.length,1);assert.deepEqual(r.events[0].participants,["a","b"]);assert.deepEqual(r.histories[0].events,r.histories[1].events);assert.equal(r.histories[2].events.length,0);
});
test("topology detects open surfaces and duplicate faces",()=>{
 const a=auditMeshTopology({positions:rest,indices,requireClosed:true});assert.equal(a.boundary,3);assert.equal(a.ok,false);assert.equal(auditMeshTopology({positions:rest,indices}).ok,true);assert.equal(auditMeshTopology({positions:rest,indices:[...indices,...indices]}).duplicate.length,1);
});
test("loop overlap preserves head and tail neighbors at wrap",()=>{
 const samples=new Float32Array([0,.1,.2,.3,.4,.5,.6,.7,.8,.9]),r=crossfadeAudioLoop({samples,overlapFrames:3});assert.equal(r.frames,7);assert.equal(r.samples[0],samples[3]);assert.equal(r.samples.at(-1),samples[2]);assert.equal(r.samples[4],samples[7]);
});
test("original effect variants are repeatable, distinct and bounded",()=>{
 const args={seed:17,count:4,duration:.25},a=synthesizeSoundVariants(args),b=synthesizeSoundVariants(args);assert.equal(a.samples,24000);assert.deepEqual(a,b);assert.ok(a.variants[0].samples.some((v,i)=>v!==a.variants[1].samples[i]));assert.ok(a.variants.every(v=>v.samples.every(x=>Math.abs(x)<=1)&&v.samples[0]===0&&v.samples.at(-1)===0));assert.equal(synthesizeSoundVariants({...args,maxSamples:1}).status,"budget");
});
test("PCM16 encoding preserves signed endpoints and WAV format",()=>{
 const b=encodePCM16Wave({samples:new Float32Array([-1,0,1]),sampleRate:8000}),v=new DataView(b.buffer);assert.equal(b.length,50);assert.equal(String.fromCharCode(...b.slice(0,4)),"RIFF");assert.equal(v.getInt16(44,true),-32768);assert.equal(v.getInt16(48,true),32767);assert.equal(v.getUint32(40,true),6);
});
test("six-legged creature exports and validates all sampled poses",()=>{
 const r=generateWorkshopCreature();assert.equal(r.summary.limbs,6);assert.equal(r.summary.bones,13);assert.equal(r.summary.triangles,360);assert.equal(r.summary.topologyOk,true);assert.equal(r.summary.failedPoses,0);assert.equal(r.summary.minimumSupport,3);assert.equal(r.rig.gltf.animations[0].channels.length,12);assert.ok(r.summary.minAreaRatio>.89&&r.summary.maxEdgeRatio<1.05);
});
test("competitive combat experiment uses actual rule transitions and disjoint holdout",()=>{
 const r=runWorkshopCompetition();assert.equal(r.status,"complete");assert.equal(r.trials,240);assert.equal(r.trainingPairs,9);assert.equal(r.attacker.id,"pierce");assert.equal(r.defender.id,"armor");assert.ok(Math.abs(r.holdoutAttackerScore-22/24)<1e-12);
});
