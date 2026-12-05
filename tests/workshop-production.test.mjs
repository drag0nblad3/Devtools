import {test} from "node:test";
import {optimizeWorkshopPolicy} from "../examples/workshop-optimization.mjs";
import assert from "node:assert/strict";
import {searchDiscreteStrategies} from "../lib/discrete-strategy-search.mjs";
import {reduceCounterexample} from "../lib/counterexample-reduction.mjs";
import {runScenarioMatrix} from "../lib/scenario-test-matrix.mjs";
import {settleActionCosts} from "../lib/action-costs.mjs";
import {selectConditionalEffects} from "../lib/conditional-effects.mjs";
import {selectTargets} from "../lib/target-selection.mjs";
import {buildLimbMesh} from "../lib/limb-mesh.mjs";
import {computeSkinInfluences} from "../lib/skin-influences.mjs";
import {exportSkinnedGLTF} from "../lib/skinned-gltf.mjs";
import {retargetRotations} from "../lib/rotation-retarget.mjs";
import {advanceDialogue} from "../lib/stateful-dialogue.mjs";
import {advanceQuestObjectives} from "../lib/quest-objectives.mjs";
import {planSlotDrop} from "../lib/drag-drop-transaction.mjs";
import {renderPolyphonicAudio} from "../lib/polyphonic-audio.mjs";
import {comparePerformance} from "../lib/performance-regression.mjs";
import {planSpriteSheet} from "../lib/sprite-sheet-frames.mjs";
test("strategy optimization uses only training rank despite reversed holdout score",()=>{
 const args={parameters:[{id:"x",values:[0,1,2]},{id:"y",values:[0,1]}],trainSeeds:[1,2],holdoutSeeds:[3,4],seed:17,population:12,generations:8,elite:3,evaluate:(p,s)=>(s<=2?1:-1)*(p.x*2+p.y)};
 const a=searchDiscreteStrategies(args);assert.deepEqual(a,searchDiscreteStrategies(args));assert.equal(a.ranked[0].trainScore,5);assert.equal(a.ranked[0].holdoutScore,-5);assert.ok(a.evaluated<=6);assert.equal(searchDiscreteStrategies({...args,maxProposals:1}).status,"budget");
});
test("counterexample reduction preserves intended failure",()=>{
 const fails=s=>s.includes("open")&&s.includes("break")&&s.indexOf("open")<s.indexOf("break");const r=reduceCounterexample({script:["noise","open","wait","unused","break","last"],fails});assert.deepEqual(r.script,["open","break"]);assert.equal(reduceCounterexample({script:["wait"],fails}).status,"not_reproduced");
});
test("scenario matrix gives deterministic failure coordinates and caps work",()=>{
 const args={dimensions:[{id:"terrain",values:["flat","hill"]},{id:"mode",values:[1,2]}],seeds:[3,4],run:({config,seed})=>({ok:!(config.terrain==="hill"&&config.mode===2&&seed===4),reason:"blocked"})};const r=runScenarioMatrix(args);assert.equal(r.cases,8);assert.equal(r.failed,1);assert.deepEqual(r.failures[0].config,{terrain:"hill",mode:2});assert.equal(r.failures[0].seed,4);assert.equal(runScenarioMatrix({...args,maxCases:2}).status,"budget");
});
test("action costs debit all required resources or none",()=>{
 const r=settleActionCosts({actors:[{id:"a",resources:[{id:"act",amount:2,capacity:2},{id:"mana",amount:1,capacity:3}]}],actions:[{id:"bad",actor:"a",kind:"spend",approved:true,resources:[{id:"act",amount:1},{id:"mana",amount:2}]},{id:"good",actor:"a",kind:"spend",approved:true,resources:[{id:"act",amount:2},{id:"mana",amount:1}]},{id:"refill",actor:"a",kind:"credit",approved:true,resources:[{id:"mana",amount:8}]}]});assert.deepEqual(r.receipts.map(x=>x.status),["insufficient","committed","committed"]);assert.deepEqual(r.actors[0].resources.map(x=>x.amount),[0,3]);
});
test("conditional effect rules are ordered and missing facts do not match",()=>{
 const events=[{id:"e",kind:"hit",facts:{damage:4,critical:true}}],rules=[{id:"a",on:"hit",action:"heal",priority:1,when:[{fact:"damage",op:"gte",value:3}]},{id:"b",on:"hit",action:"burst",priority:3,when:[{fact:"critical",op:"eq",value:true}]},{id:"c",on:"hit",action:"bad",when:[{fact:"absent",op:"neq",value:2}]}];const r=selectConditionalEffects({events,rules});assert.deepEqual(r.intents.map(x=>x.action),["burst","heal"]);assert.equal(selectConditionalEffects({events,rules,maxChecks:2}).intents.length,0);
});
test("target selection respects explicit visibility relation and range",()=>{
 const r=selectTargets({origin:[0,0,0],maxRange:3,relations:["enemy"],candidates:[{id:"a",position:[1,0,0],relation:"enemy",visible:false,alive:true},{id:"b",position:[2,0,0],relation:"enemy",visible:true,alive:true},{id:"c",position:[0,0,0],relation:"friend",visible:true,alive:true}]});assert.deepEqual(r,[{id:"b",distance:2}]);
});
const makeRig=()=>{
 const mesh=buildLimbMesh({rings:[{center:[0,0,0],radius:.3},{center:[0,1,0],radius:.2},{center:[0,2,0],radius:.15}],segments:12});
 const bones=[{id:"a",parent:null,translation:[0,0,0]},{id:"b",parent:"a",translation:[0,1,0]}];
 const skin=computeSkinInfluences({vertices:mesh.positions,bones:[{id:"a",start:[0,0,0],end:[0,1,0]},{id:"b",start:[0,1,0],end:[0,2,0]}],maxInfluences:2});
 return exportSkinnedGLTF({...mesh,bones,influences:skin.influences,animations:[{id:"bend",tracks:[{bone:"b",keys:[{time:0,rotation:[0,0,0,1]},{time:1,rotation:[0,0,1,0]}]}]}]});
};
test("animated glTF contains aligned binary accessors, normalized weights and inverse binds",()=>{
 const {gltf,binary}=makeRig();assert.equal(gltf.asset.version,"2.0");assert.equal(gltf.buffers[0].byteLength,binary.length);assert.deepEqual(gltf.skins[0].joints,[0,1]);assert.equal(gltf.animations[0].channels[0].target.node,1);
 for(const v of gltf.bufferViews)assert.ok(v.byteOffset%4===0&&v.byteOffset+v.byteLength<=binary.length);
 const get=idx=>gltf.bufferViews[gltf.accessors[idx].bufferView],d=new DataView(binary.buffer),attrs=gltf.meshes[0].primitives[0].attributes,w=get(attrs.WEIGHTS_0),n=get(attrs.NORMAL),bind=get(gltf.skins[0].inverseBindMatrices);
 for(let i=0;i<gltf.accessors[attrs.POSITION].count;i++){let sum=0;for(let j=0;j<4;j++)sum+=d.getFloat32(w.byteOffset+(4*i+j)*4,true);assert.ok(Math.abs(sum-1)<1e-6);assert.ok(Math.abs(Math.hypot(...[0,1,2].map(j=>d.getFloat32(n.byteOffset+(3*i+j)*4,true)))-1)<1e-6)}
 assert.equal(d.getFloat32(bind.byteOffset+(16+13)*4,true),-1);
});
test("rotation retarget keeps target rest pose and continuous normalized signs",()=>{
 const h=Math.SQRT1_2,r=retargetRotations({tracks:[{bone:"a",keys:[{time:0,rotation:[0,0,0,1]},{time:1,rotation:[0,0,h,h]},{time:2,rotation:[0,0,-h,-h]}]}],mapping:[{source:"a",target:"b",parentCompatible:true}],sourceRest:[{id:"a",rotation:[0,0,0,1]}],targetRest:[{id:"b",rotation:[0,0,h,h]}]});assert.ok(Math.abs(r.tracks[0].keys[0].rotation[2]-h)<1e-12);assert.ok(Math.abs(r.tracks[0].keys[1].rotation[2]-1)<1e-12);assert.deepEqual(r.tracks[0].keys[1].rotation,r.tracks[0].keys[2].rotation);
});
test("dialogue uses current facts and revision with atomic choice effects",()=>{
 const nodes=[{id:"a",terminal:false,choices:[{id:"ask",to:"b",when:{trusted:true},set:{key:true}}]},{id:"b",terminal:false,choices:[{id:"end",to:"c",when:{key:true},set:{done:true}}]},{id:"c",terminal:true,choices:[]}];
 const r=advanceDialogue({nodes,state:{node:"a",revision:0,facts:{trusted:true}},choices:[{id:"1",choice:"ask",expected:0,approved:true},{id:"stale",choice:"end",expected:0,approved:true},{id:"2",choice:"end",expected:1,approved:true}]});assert.equal(r.terminal,true);assert.deepEqual(r.receipts.map(x=>x.status),["committed","stale","committed"]);assert.equal(r.state.facts.done,true);
});
test("quest progress never cascades prerequisite completion within the same event",()=>{
 const objectives=[{id:"a",kind:"find",goal:1,progress:0,requires:[]},{id:"b",kind:"find",goal:1,progress:0,requires:["a"]}];const r=advanceQuestObjectives({objectives,events:[{id:"1",kind:"find",quantity:1},{id:"2",kind:"find",quantity:1}]});assert.deepEqual(r.receipts.map(x=>x.updates.map(u=>u.id)),[["a"],["b"]]);assert.ok(r.objectives.every(x=>x.progress===1));
});
test("slot drop verifies both kinds, revision, and unique instance custody",()=>{
 const slots=[{id:"a",accepts:["card"],item:{id:"x",kind:"card"}},{id:"b",accepts:["card"],item:{id:"y",kind:"card"}}],args={slots,source:"a",target:"b",item:"x",expectedRevision:1,revision:1,allowSwap:true,approved:true};const r=planSlotDrop(args);assert.equal(r.status,"committed");assert.deepEqual(r.slots.map(x=>x.item.id),["y","x"]);assert.equal(slots[0].item.id,"x");assert.equal(planSlotDrop({...args,expectedRevision:0}).status,"stale");
});
test("polyphonic stereo PCM has bounded peak and valid header",()=>{
 const notes=[{start:0,duration:4,pitch:69,velocity:127}],voices=[{notes,gain:1,pan:-1,harmonics:[1,.5]},{notes,gain:1,pan:1,harmonics:[1,.5]}];const r=renderPolyphonicAudio({voices,sampleRate:8000});assert.equal(r.samples,4000);assert.equal(r.wav.length,16044);assert.equal(new DataView(r.wav.buffer).getUint16(22,true),2);assert.ok(r.peak<=.95);assert.ok(r.wav.slice(44).some(x=>x!==0));assert.equal(renderPolyphonicAudio({voices,maxOps:1}).status,"budget");
});
test("performance comparison rejects incompatible workloads and reports regressions",()=>{
 const baseline=[{id:"a",workload:"fixed",samples:[1,1,1,1,1]},{id:"b",workload:"other",samples:[1,1,1,1,1]}],candidate=[{id:"a",workload:"fixed",samples:[1,1,1,1,3]},{id:"b",workload:"changed",samples:[1,1,1,1,1]}];const r=comparePerformance({baseline,candidate,limits:[{id:"a",metric:"p95",maxRatio:1.2},{id:"b",metric:"median",maxRatio:1.2}]});assert.deepEqual(r.results.map(x=>x.status),["regression","insufficient"]);assert.equal(r.ok,false);
});
test("sprite manifests preserve fixed frame order and explicit pixel budget",()=>{
 const args={views:["front","side"],poses:["rest","bend"],frameWidth:256,frameHeight:256,columns:2,padding:0};const r=planSpriteSheet(args);assert.equal(r.width,512);assert.equal(r.height,512);assert.deepEqual(r.frames.map(x=>[x.pose,x.view,x.x,x.y]),[["rest","front",0,0],["rest","side",256,0],["bend","front",0,256],["bend","side",256,256]]);assert.equal(planSpriteSheet({...args,maxPixels:10}).status,"budget");
});

test("policy optimization uses independent scenarios and preserves minimal failing reproduction",()=>{
 const r=optimizeWorkshopPolicy();assert.equal(r.search.status,"complete");assert.equal(r.search.evaluated,28);assert.equal(r.search.trials,1536);assert.deepEqual(r.search.ranked[0].parameters,{guardAt:4,attackCost:3,reserve:0});assert.equal(r.search.ranked[0].holdoutScore,1);assert.equal(r.matrix.cases,288);assert.equal(r.matrix.defeatsOrDraws,102);assert.deepEqual(r.reducer.script,["spend","spend"]);
});
