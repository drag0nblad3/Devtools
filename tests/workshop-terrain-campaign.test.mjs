import {test} from "node:test";
import assert from "node:assert/strict";
import {sampleTerrainFeet} from "../lib/terrain-foot-sampling.mjs";
import {evaluateSupportPolygon} from "../lib/support-polygon.mjs";
import {advanceFootLocks} from "../lib/stance-foot-lock.mjs";
import {planBodyHeight} from "../lib/body-height-planning.mjs";
import {auditUVOverlap} from "../lib/uv-overlap-audit.mjs";
import {unwrapCurvedStrip} from "../lib/curved-strip-uv.mjs";
import {auditCampaignSolvability} from "../lib/campaign-solvability.mjs";
import {synthesizeInstruments} from "../lib/instrument-synthesis.mjs";
import {collectBenchmarkSamples} from "../lib/benchmark-samples.mjs";
import {simulateTerrainLocomotion} from "../examples/workshop-terrain-locomotion.mjs";
import {runEvolvingCombat} from "../examples/workshop-evolving-combat.mjs";
import {runCampaignAudit} from "../examples/workshop-campaign-audit.mjs";
test("bilinear contact sampling reports height gradient and explicit rejection",()=>{
 const args={width:2,height:2,heights:new Float64Array([0,1,0,1]),feet:[{id:"a",position:[.5,0,.5]},{id:"b",position:[2,0,0]}],maxSlope:1,maxStep:1};
 const r=sampleTerrainFeet(args);assert.equal(r[0].position[1],.5);assert.equal(r[0].slope,1);assert.equal(r[0].status,"reachable");assert.equal(r[1].status,"outside");assert.equal(sampleTerrainFeet({...args,maxSlope:.5})[0].status,"steep");assert.equal(sampleTerrainFeet({...args,maxStep:.1})[0].status,"step_limit");
});
test("support hull distinguishes outside, inside and degenerate contact sets",()=>{
 const contacts=[[0,0],[2,0],[2,2],[0,2],[1,1]],a=evaluateSupportPolygon({contacts,center:[1,1]});assert.equal(a.stable,true);assert.equal(a.margin,1);assert.equal(a.hull.length,4);assert.equal(evaluateSupportPolygon({contacts,center:[3,1]}).margin,-1);assert.equal(evaluateSupportPolygon({contacts:[[0,0],[1,0],[2,0]],center:[1,0]}).status,"degenerate");
});
test("stance locks retain world contact until lift and report unsupported touchdown",()=>{
 const a=advanceFootLocks({tick:1,feet:[{id:"a",stance:true,swing:[0,0,0],touchdown:[1,0,0]}]});const b=advanceFootLocks({tick:2,locks:a.locks,feet:[{id:"a",stance:true,swing:[2,0,0],touchdown:[2,0,0]}]});assert.deepEqual(b.targets[0].position,[1,0,0]);assert.equal(b.targets[0].status,"locked");
 const c=advanceFootLocks({tick:3,locks:b.locks,feet:[{id:"a",stance:false,swing:[2,1,0],touchdown:null}]});assert.equal(c.locks.length,0);assert.equal(advanceFootLocks({tick:4,feet:[{id:"a",stance:true,swing:[2,1,0],touchdown:null}]}).targets[0].status,"unsupported");
});
test("body height intersects leg reach, speed and world height constraints",()=>{
 const legs=[{id:"a",footY:0,hipOffsetY:0,horizontal:0,maxReach:2,minVertical:1},{id:"b",footY:.5,hipOffsetY:0,horizontal:0,maxReach:2,minVertical:1}];
 assert.equal(planBodyHeight({current:1,legs,minHeight:0,maxHeight:3,maxDelta:1}).height,1.5);assert.equal(planBodyHeight({current:1,legs,minHeight:0,maxHeight:3,maxDelta:.1}).status,"conflict");assert.equal(planBodyHeight({current:1,legs:[{...legs[0],horizontal:3}],minHeight:0,maxHeight:3}).status,"unreachable");
});
test("UV overlap distinguishes shared edges from positive area overlap",()=>{
 const uvs=[[0,0],[1,0],[1,1],[0,1]],indices=[[0,1,2],[0,2,3]];
 assert.equal(auditUVOverlap({uvs,indices}).ok,true);const r=auditUVOverlap({uvs,indices:[...indices,[0,1,2]]});assert.equal(r.ok,false);assert.equal(r.overlaps.length,1);assert.ok(Math.abs(r.overlaps[0].area-.5)<1e-10);assert.equal(auditUVOverlap({uvs,indices,maxCells:0}).status,"budget");
});
test("curved strip unwrap shares ring vertices except the longitudinal seam",()=>{
 const rings=[0,1,2].map(y=>[[1,y,0],[0,y,1],[-1,y,0],[0,y,-1]]);const r=unwrapCurvedStrip({rings});assert.equal(r.mesh.positions.length,15);assert.equal(r.mesh.indices.length,16);assert.deepEqual(r.mesh.positions[0],r.mesh.positions[4]);assert.deepEqual(r.mesh.uvs[0],[0,0]);assert.deepEqual(r.mesh.uvs[4],[1,0]);assert.equal(auditUVOverlap(r.mesh).ok,true);
});
test("campaign audit distinguishes existence of an ending from all states having an ending",()=>{
 const r=runCampaignAudit();assert.equal(r.unsafe.solvable,true);assert.equal(r.unsafe.allStatesSolvable,false);assert.deepEqual(r.unsafe.witness.path,["shortcut"]);assert.equal(r.safe.allStatesSolvable,true);assert.equal(r.safe.trappedStates,0);
});
test("campaign exploration budgets do not assert solvability",()=>{
 const nodes=[{id:"a",terminal:false,edges:[{id:"go",to:"b",cost:0,when:{},set:{},once:false}]},{id:"b",terminal:true,edges:[]}],initial={node:"a",budget:0,revision:0,facts:{},visited:[]};
 assert.equal(auditCampaignSolvability({nodes,initial,maxStates:1}).status,"budget");assert.equal(auditCampaignSolvability({nodes,initial}).allStatesSolvable,true);
});
test("instrument synthesis renders release tails, stereo pan and bounded peak",()=>{
 const voices=[{gain:.8,pan:-1,harmonics:[1,.4],envelope:{attack:.01,decay:.02,sustain:.5,release:.1},notes:[{start:0,duration:.1,pitch:69,velocity:1}]}],args={voices,sampleRate:8000};const r=synthesizeInstruments(args);assert.equal(r.frames,1600);assert.ok(r.samples.slice(1600).some(x=>x!==0));assert.ok(r.samples.every((x,i)=>i%2===0||x===0));assert.ok(r.peak<=.95);assert.deepEqual(r,synthesizeInstruments(args));assert.equal(synthesizeInstruments({...args,maxOps:0}).status,"budget");
});
test("benchmark collector separates warmups and measurements and uses injected clock",()=>{
 let time=0,calls=0;const r=collectBenchmarkSamples({cases:[{id:"a",workload:"fixed",run:()=>{calls++;time+=3}}],clock:()=>time,warmups:2,repetitions:4});assert.equal(r.runs,6);assert.equal(calls,6);assert.deepEqual(r.benchmarks[0].samples,[3,3,3,3]);assert.equal(collectBenchmarkSamples({cases:[{id:"a",workload:"fixed",run:()=>{}}],clock:()=>0,maxRuns:0}).status,"budget");
});
test("terrain locomotion locks stance feet and keeps targets reachable on a gentle slope",()=>{
 const r=simulateTerrainLocomotion();assert.equal(r.summary.frames,81);assert.equal(r.summary.stableFrames,81);assert.equal(r.summary.minimumSupport,3);assert.equal(r.summary.heightConflicts,0);assert.equal(r.summary.clamped,0);assert.equal(r.summary.maxStanceDrift,0);assert.ok(r.summary.maxTargetError<1e-10);assert.ok(r.summary.minimumMargin>.57);
});
test("actual combat coevolution uses seat pairs and improves against initial policies",()=>{
 const r=runEvolvingCombat();assert.equal(r.search.status,"complete");assert.equal(r.searchCombatGames,816);assert.equal(r.search.trainingPairs,24);assert.equal(r.search.holdoutAttackerScore,.5);assert.equal(r.holdout.attackerVsInitial,1);assert.equal(r.holdout.defenderVsInitial,1);assert.equal(r.holdout.initialVsInitial,.5);
});
