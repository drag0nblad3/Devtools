import {test} from "node:test";
import assert from "node:assert/strict";
import {solveTwoBoneIK} from "../lib/two-bone-ik.mjs";
import {solveTwoBonePose} from "../lib/two-bone-pose.mjs";
import {buildSkeletonRest} from "../lib/skeleton-rest.mjs";
import {resolveBoneSockets} from "../lib/bone-socket-transforms.mjs";
import {deriveHistoryQuestSeeds} from "../lib/history-quest-seeds.mjs";
import {affectedTerrainChunks} from "../lib/terrain-edit-chunks.mjs";
import {layoutEditorGraph} from "../lib/editor-graph-layout.mjs";
import {layoutPlanarUVIslands} from "../lib/planar-uv-islands.mjs";
import {coevolvePolicies} from "../lib/coevolving-policies.mjs";
import {synthesizeAmbientLayers} from "../lib/ambient-layer-synthesis.mjs";
import {generateIKCreature} from "../examples/workshop-ik-creature.mjs";
import {runHistoryQuest} from "../examples/workshop-history-quest.mjs";
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
test("IK preserves segment lengths and reports unreachable targets",()=>{
 const a=solveTwoBoneIK({origin:[0,0,0],target:[1,0,0],pole:[0,1,0],upper:1,lower:1});assert.ok(distance(a.joint,[0,0,0])-1<1e-12);assert.ok(Math.abs(distance(a.joint,a.end)-1)<1e-12);assert.equal(a.clamped,false);
 const b=solveTwoBoneIK({origin:[0,0,0],target:[3,0,0],pole:[0,1,0],upper:1,lower:1});assert.equal(b.clamped,true);assert.ok(b.error>1);
});
test("two-bone local pose reconstructs target through skeleton world transforms",()=>{
 const r=solveTwoBonePose({origin:[0,0,0],restJoint:[1,0,0],restEnd:[2,0,0],target:[0,1,1],pole:[1,0,0]});const pose=buildSkeletonRest({bones:[{id:"a",parent:null,translation:[0,0,0],rotation:r.upper},{id:"b",parent:"a",translation:[1,0,0],rotation:r.lower},{id:"tip",parent:"b",translation:[1,0,0]}]});assert.ok(distance(pose.matrices[2].slice(12,15),r.end)<1e-12);
});
test("rigid bone socket includes local position under rotated parent",()=>{
 const p=buildSkeletonRest({bones:[{id:"a",parent:null,translation:[2,0,0],rotation:[0,0,Math.SQRT1_2,Math.SQRT1_2]}]});const m=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,0,1];const r=resolveBoneSockets({joints:[{id:"a",matrix:p.matrices[0]}],sockets:[{id:"item",bone:"a",local:m}]});assert.ok(distance(r.sockets[0].matrix.slice(12,15),[2,1,0])<1e-12);
});
test("history quest seeds exclude future observations, hidden participants and weak reports",()=>{
 const events=[{id:"e",kind:"meeting",location:"town",tick:1,participants:["a","b"]}],templates=[{id:"q",kind:"meeting",objective:"ask",goal:1,maxAge:10,minConfidenceBps:8000}],args={events,templates,actor:"observer",tick:5,observations:[{actor:"observer",event:"e",observed:2,confidenceBps:8500,knownParticipants:["a"]},{actor:"observer",event:"e",observed:6,confidenceBps:10000,knownParticipants:["b"]}]};const r=deriveHistoryQuestSeeds(args);assert.deepEqual(r.seeds[0].participants,["a"]);assert.equal(r.seeds[0].confidenceBps,8500);assert.equal(deriveHistoryQuestSeeds({...args,tick:20}).seeds.length,0);
});
test("height vertex changes dirty all adjacent chunks at a seam",()=>{
 const r=affectedTerrainChunks({width:9,height:9,chunkSize:4,patch:[{index:40,from:0,to:1}]});assert.deepEqual(r.chunks,[{x:0,y:0},{x:1,y:0},{x:0,y:1},{x:1,y:1}]);assert.equal(affectedTerrainChunks({width:9,height:9,chunkSize:4,patch:[{index:40,from:0,to:1}],maxChecks:1}).status,"budget");
});
test("editor graph layout places prerequisites before dependent nodes",()=>{
 const nodes=["a","b","c"].map(id=>({id,width:100,height:30})),edges=[{id:"ab",from:"a",to:"b"},{id:"bc",from:"b",to:"c"}],r=layoutEditorGraph({nodes,edges});assert.deepEqual(r.nodes.map(x=>x.level),[0,1,2]);assert.equal(r.width,460);assert.equal(layoutEditorGraph({nodes,edges:[...edges,{id:"ca",from:"c",to:"a"}]}).status,"cycle");
});
test("planar UV islands merge adjacent planar faces without losing source order",()=>{
 const positions=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[1,1,1]],indices=[[0,1,2],[0,2,3],[1,4,2]],r=layoutPlanarUVIslands({positions,indices,chartSize:16,padding:2});assert.equal(r.charts.length,2);assert.equal(r.mesh.positions.length,7);assert.deepEqual(r.charts[0].faces,[0,1]);assert.deepEqual(r.mesh.indices.map(f=>f.map(i=>r.mesh.sourceVertices[i])),indices);assert.ok(r.mesh.uvs.flat().every(x=>x>0&&x<1));assert.equal(layoutPlanarUVIslands({positions,indices,maxPixels:1}).status,"budget");
});
test("coevolution mutates both policy pools and holds out evaluation",()=>{
 const args={attacker:{parameters:[{id:"power",values:[0,1,2,3]}],initial:[0]},defender:{parameters:[{id:"armor",values:[0,1,2,3]}],initial:[0]},trainSeeds:[1,2],holdoutSeeds:[3,4],evaluate:({attacker,defender})=>Math.min(1,Math.max(0,.5+(attacker.power-defender.armor)/6)),seed:17,rounds:5,proposals:8};const r=coevolvePolicies(args);assert.equal(r.status,"complete");assert.equal(r.attacker.parameters.power,3);assert.equal(r.defender.parameters.armor,3);assert.equal(r.holdoutAttackerScore,.5);assert.equal(r.trials,26);assert.equal(coevolvePolicies({...args,maxChecks:0}).status,"budget");
});
test("cyclic ambient layers yield deterministic bounded stereo PCM",()=>{
 const args={layers:[{gain:.5,noiseMix:.95,smoothing:.98,pan:-.3,cycles:23,modulationCycles:2}],seed:17,seconds:.25,sampleRate:8000},a=synthesizeAmbientLayers(args);assert.deepEqual(a,synthesizeAmbientLayers(args));assert.equal(a.frames,2000);assert.equal(a.samples.length,4000);assert.ok(a.samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=.951));assert.equal(synthesizeAmbientLayers({...args,maxSamples:1}).status,"budget");
});
test("IK creature tracks all sampled targets with valid CPU deformation",()=>{
 const r=generateIKCreature();assert.equal(r.summary.poses,17);assert.equal(r.summary.limbs,6);assert.equal(r.summary.clamped,0);assert.equal(r.summary.failedPoses,0);assert.ok(r.summary.maxFKError<1e-10&&r.summary.maxTargetError<1e-10);assert.ok(r.summary.minAreaRatio>.92&&r.summary.maxEdgeRatio<1.03);assert.equal(r.rig.gltf.animations[0].channels.length,12);
});
test("observed character history generates quest progression and conditional dialogue",()=>{
 const r=runHistoryQuest();assert.equal(r.history.events.length,3);assert.equal(r.result.seeds.length,1);assert.deepEqual(r.result.seeds[0].participants,["smith"]);assert.equal(r.progress.objectives[0].progress,1);assert.equal(r.dialogue.terminal,true);
});
