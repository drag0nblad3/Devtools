import {test} from "node:test";
import assert from "node:assert/strict";
import {findParetoFront} from "../lib/pareto-front.mjs";
import {auditAdversarialPolicies} from "../lib/adversarial-policy-audit.mjs";
import {planPacingSequence} from "../lib/pacing-sequence.mjs";
import {advanceCampaign} from "../lib/campaign-branches.mjs";
import {assembleCharacterMesh} from "../lib/character-mesh-assembly.mjs";
import {layoutTriangleUVs} from "../lib/triangle-uv-layout.mjs";
import {bakeChartMaterials} from "../lib/chart-material-bake.mjs";
import {computeVertexNormals} from "../lib/mesh-vertex-normals.mjs";
import {planEnvironmentalAudio} from "../lib/audio-environment.mjs";
import {sampleEnvelope} from "../lib/instrument-envelope.mjs";
import {auditRenderSuite} from "../lib/render-suite-audit.mjs";
import {buildSkeletonRest} from "../lib/skeleton-rest.mjs";
import {generateQuestTemplates} from "../lib/quest-template-generation.mjs";
import {generateWorkshopCharacter} from "../examples/workshop-character.mjs";
import {runWorkshopCampaign} from "../examples/workshop-campaign.mjs";
test("Pareto selection retains competing objectives and reports dominance",()=>{
 const candidates=[{id:"a",metrics:{score:5,cost:5}},{id:"b",metrics:{score:4,cost:2}},{id:"c",metrics:{score:3,cost:3}}],objectives=[{id:"score",direction:"max"},{id:"cost",direction:"min"}];
 const r=findParetoFront({candidates,objectives});assert.deepEqual(r.front,["a","b"]);assert.deepEqual(r.dominated,[{id:"c",by:"b"}]);assert.equal(findParetoFront({candidates,objectives,maxChecks:1}).status,"budget");
});
test("adversarial audit selects worst-case training score, not holdout or average",()=>{
 const r=auditAdversarialPolicies({policies:["risky","steady"],challenges:["a","b"],trainSeeds:[1],holdoutSeeds:[2],evaluate:({policy,challenge,seed})=>seed===2?Number(policy==="risky"):policy==="steady"?.6:challenge==="a"?1:.5});
 assert.equal(r.ranked[0].policy,"steady");assert.equal(r.holdout.policy,"steady");assert.equal(r.holdout.mean,0);assert.equal(r.trials,6);
});
test("pacing respects prerequisite and budget even when an early intense beat is attractive",()=>{
 const beats=[{id:"a",kind:"setup",intensity:.2,cost:1,requires:[]},{id:"b",kind:"combat",intensity:1,cost:2,requires:["a"]}];
 assert.deepEqual(planPacingSequence({beats,targets:[1,1],budget:3}).sequence,["a","b"]);assert.equal(planPacingSequence({beats,targets:[1,1],budget:2}).status,"shortfall");
});
test("campaign transitions preserve authority, facts, budget and stale revisions",()=>{
 const nodes=[{id:"a",terminal:false,edges:[{id:"go",to:"b",cost:2,when:{ready:true},set:{done:true},once:true}]},{id:"b",terminal:true,edges:[]}];
 const r=advanceCampaign({nodes,state:{node:"a",revision:1,budget:3,facts:{ready:true},visited:[]},commands:[{id:"old",edge:"go",expected:0,approved:true},{id:"yes",edge:"go",expected:1,approved:true}]});assert.deepEqual(r.receipts.map(x=>x.status),["stale","committed"]);assert.equal(r.state.budget,1);assert.equal(r.state.facts.done,true);
});
const positions=[[0,0,0],[1,0,0],[0,1,0]],indices=[[0,1,2]];
test("mesh assembly transforms parts and remaps normalized weights",()=>{
 const p={id:"p",positions,indices,influences:positions.map(()=>[{bone:"local",weight:2}]),boneMap:{local:"root"},scale:2,translation:[1,0,0]};
 const r=assembleCharacterMesh({parts:[p,{...p,id:"q"}],bones:[{id:"root",parent:null,translation:[0,0,0]}]});assert.deepEqual(r.mesh.positions[1],[3,0,0]);assert.deepEqual(r.mesh.indices[1],[3,4,5]);assert.deepEqual(r.mesh.influences[0],[{bone:"root",weight:1}]);
});
test("UV chart duplicates seam data with padded bounded coordinates",()=>{
 const r=layoutTriangleUVs({positions,indices,chartSize:8,padding:2,normals:positions.map(()=>[0,0,1])});assert.equal(r.width,12);assert.equal(r.mesh.uvs.length,3);assert.ok(r.mesh.uvs.flat().every(v=>v>0&&v<1));assert.deepEqual(r.mesh.normals[0],[0,0,1]);
 assert.equal(layoutTriangleUVs({positions,indices,maxPixels:1}).status,"budget");
});
test("chart bake fills edge padding and leaves unoccupied pixels clear",()=>{
 const r=bakeChartMaterials({width:8,height:8,charts:[{face:0,x:2,y:2,width:2,height:2,material:"red"}],materials:[{id:"red",color:[200,10,5]}],padding:1});
 assert.equal(r.covered,16);assert.deepEqual([...r.pixels.slice((8+1)*3,(8+1)*3+3)],[200,10,5]);assert.deepEqual([...r.pixels.slice(0,3)],[0,0,0]);
});
test("shared vertex normals have unit length and expected winding",()=>{assert.deepEqual(computeVertexNormals({positions,indices}),positions.map(()=>[0,0,1]))});
test("environment mix uses distance and occlusion and respects voice admission",()=>{
 const r=planEnvironmentalAudio({listener:{position:[0,0,0],right:[1,0,0]},sources:[{id:"a",position:[2,0,0],gain:1,occlusion:0,reference:1,maxDistance:10},{id:"b",position:[1,0,0],gain:1,occlusion:1,reference:1,maxDistance:10}],maxVoices:1});
 assert.equal(r.active[0].id,"a");assert.equal(r.active[0].gain,.25);assert.equal(r.active[0].pan,1);assert.deepEqual(r.omitted,["b"]);
});
test("ADSR releases from the actual held amplitude on an early note end",()=>{
 const r=sampleEnvelope({attack:2,decay:1,sustain:.5,release:2,noteDuration:1,times:[0,.5,1,2,3]});assert.deepEqual(r,[0,.25,.5,.25,0]);
});
test("render suite refuses missing or incompatible frames and checks pixel thresholds",()=>{
 const r=auditRenderSuite({expected:[{id:"a",settings:"fixed"},{id:"b",settings:"fixed"},{id:"c",settings:"fixed"}],comparisons:[{id:"a",settings:"fixed",fraction:.02,meanChannelDifference:1,compared:10},{id:"b",settings:"changed",fraction:0,meanChannelDifference:0,compared:10}]});
 assert.deepEqual(r.results.map(x=>x.status),["regression","incompatible","missing"]);assert.equal(r.ok,false);
});
test("rest TRS inverse binds cancel parent rotation and nonuniform scale",()=>{
 const h=Math.SQRT1_2,r=buildSkeletonRest({bones:[{id:"root",parent:null,translation:[1,2,3],rotation:[0,0,h,h],scale:[2,3,1]},{id:"child",parent:"root",translation:[1,0,0],rotation:[h,0,0,h],scale:[1,2,1]}]});
 for(let i=0;i<2;i++){const a=r.matrices[i],b=r.inverseBindMatrices[i];for(let col=0;col<4;col++)for(let row=0;row<4;row++){let value=0;for(let k=0;k<4;k++)value+=a[k*4+row]*b[col*4+k];assert.ok(Math.abs(value-Number(row===col))<1e-10)}}
 assert.ok(Math.abs(r.matrices[1][13]-4)<1e-10);
});
test("quest generation preserves local eligibility, dependencies and deterministic seed",()=>{
 const args={slots:[{id:"a",kind:"search",requires:[]},{id:"b",kind:"search",requires:["a"]}],templates:[{id:"x",kind:"search",event:"find",goal:1,weight:1,when:{known:true}},{id:"y",kind:"search",event:"read",goal:2,weight:1,when:{}}],facts:{known:false},seed:17};const r=generateQuestTemplates(args);assert.deepEqual(r,generateQuestTemplates(args));assert.deepEqual(r.objectives.map(x=>x.template),["y","y"]);assert.deepEqual(r.objectives[1].requires,["a"]);
});
test("character generation creates textured animated rig and chart padding",()=>{
 const r=generateWorkshopCharacter();assert.deepEqual(r.summary,{parts:4,sourceVertices:104,triangles:192,uvVertices:576,bones:4,width:280,height:280,covered:76800,binaryBytes:33724});const p=r.rig.gltf.meshes[0].primitives[0];assert.ok(Number.isSafeInteger(p.attributes.TEXCOORD_0));assert.equal(p.material,0);assert.equal(r.rig.gltf.images[0].uri,"character.png");assert.equal(r.rig.gltf.animations[0].name,"gesture");
});
test("campaign example integrates pacing, generated quest, stateful ending and robust policy",()=>{
 const r=runWorkshopCampaign();assert.equal(r.pacing.error,0);assert.equal(r.pacing.used,11);assert.equal(r.campaign.terminal,true);assert.ok(r.quest.objectives.every(o=>o.progress===o.goal));assert.equal(r.audit.ranked[0].policy,"guard");assert.deepEqual(r.front.front,["adapt","guard"]);
});
