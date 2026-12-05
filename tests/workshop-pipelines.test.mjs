import {test} from "node:test";
import assert from "node:assert/strict";
import {generateMechanicCandidates} from "../lib/mechanic-candidates.mjs";
import {evaluateStrategyTournament} from "../lib/strategy-tournament.mjs";
import {analyzeDifficulty} from "../lib/difficulty-profile.mjs";
import {settleAbilities} from "../lib/ability-commitments.mjs";
import {resolveDamage} from "../lib/damage-resolution.mjs";
import {auditFiniteRules} from "../lib/finite-rule-audit.mjs";
import {buildLimbMesh} from "../lib/limb-mesh.mjs";
import {computeSkinInfluences} from "../lib/skin-influences.mjs";
import {retargetTranslations} from "../lib/retarget-translations.mjs";
import {auditNarrativeFacts} from "../lib/narrative-facts.mjs";
import {EditorHistory} from "../lib/editor-history.mjs";
import {routePanelHits} from "../lib/grid-hit-routing.mjs";
import {generateNotePlan} from "../lib/procedural-note-plan.mjs";
import {synthesizeNotePlan} from "../lib/note-synthesis.mjs";
import {exportMeshOBJ} from "../lib/mesh-obj-export.mjs";
import {runWorkshopDesign} from "../examples/workshop-design.mjs";
test("mechanical grammar excludes forbidden combinations and reports budget",()=>{
 const slots=["attack","effect"],options=[{id:"a",slot:"attack",cost:2,features:["hit"]},{id:"b",slot:"attack",cost:3,features:["hit"]},{id:"c",slot:"effect",cost:1,features:["heal"]},{id:"d",slot:"effect",cost:1,features:["block"]}];
 const r=generateMechanicCandidates({slots,options,forbidden:[["a","c"]]});assert.equal(r.candidates.length,3);assert.ok(r.candidates.every(x=>x.id!==JSON.stringify(["a","c"])));assert.equal(generateMechanicCandidates({slots,options,maxCandidates:1}).status,"budget");
});
test("strategy tournament balances side bias and never splits paired games",()=>{
 const r=evaluateStrategyTournament({strategies:["B","A"],seeds:[1,2],play:()=>({result:"a",turns:1})});assert.equal(r.games.length,4);assert.deepEqual(r.rankings.map(x=>x.score),[.5,.5]);
 const limited=evaluateStrategyTournament({strategies:["a","b"],seeds:[1,2],play:()=>({result:"a",turns:1}),maxGames:3});assert.equal(limited.games.length,2);assert.equal(limited.status,"budget");
});
test("difficulty profile separates spikes from insufficient evidence",()=>{
 const r=analyzeDifficulty({encounters:[{id:"a",wins:16,losses:4,draws:0},{id:"b",wins:6,losses:14,draws:0},{id:"c",wins:1,losses:0,draws:0}]});assert.equal(r[0].status,"target");assert.equal(r[1].status,"hard");assert.equal(r[1].spike,true);assert.equal(r[2].status,"insufficient");
});
test("abilities enforce cooldown, charge capacity and authorized restore",()=>{
 const r=settleAbilities({abilities:[{id:"x",charges:2,capacity:3,cooldown:2,readyAt:0}],tick:1,actions:[{id:"a",ability:"x",kind:"use",amount:1,approved:true},{id:"b",ability:"x",kind:"use",amount:1,approved:true},{id:"c",ability:"x",kind:"restore",amount:9,approved:true}]});assert.deepEqual(r.receipts.map(x=>x.status),["used","cooldown","restored"]);assert.equal(r.abilities[0].charges,3);assert.equal(r.abilities[0].readyAt,3);
});
test("damage resolves armor, pierce, resistance, shield and overkill in order",()=>{
 const r=resolveDamage({targets:[{id:"a",hp:5,maxHP:5,shield:2,defenses:[{type:"fire",armor:3,resistanceBps:5000}]}],hits:[{id:"h",target:"a",approved:true,components:[{type:"fire",amount:10,pierce:1},{type:"cold",amount:8}]}]});assert.equal(r.targets[0].hp,0);assert.equal(r.receipts[0].shieldLoss,2);assert.equal(r.receipts[0].hpLoss,5);assert.equal(r.receipts[0].components[1].overkill,5);
});
test("finite rule audit finds a replayable invariant failure and bounded states",()=>{
 const common={initial:{n:0},key:s=>String(s.n),commands:()=>["inc"],step:s=>({n:s.n+1}),invariant:s=>s.n<3};const r=auditFiniteRules(common);assert.equal(r.status,"violation");assert.deepEqual(r.witness,["inc","inc","inc"]);assert.equal(auditFiniteRules({...common,maxStates:1}).status,"budget");
});
const meshArgs={rings:[{center:[0,0,0],radius:.3},{center:[0,1,0],radius:.25},{center:[.3,2,0],radius:.18}],segments:16};
test("swept limb mesh has closed consistently wound edge incidence",()=>{
 const m=buildLimbMesh(meshArgs);assert.equal(m.positions.length,50);assert.equal(m.indices.length,96);const edges=new Map();for(const f of m.indices)for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3],k=a<b?a+":"+b:b+":"+a,r=edges.get(k)??[0,0];r[0]++;r[1]+=a<b?1:-1;edges.set(k,r)}assert.ok([...edges.values()].every(([n,d])=>n===2&&d===0));
});
test("skin weights are finite, normalized and limited to selected bones",()=>{
 const m=buildLimbMesh(meshArgs),bones=[{id:"upper",start:[0,0,0],end:[0,1,0]},{id:"lower",start:[0,1,0],end:[.3,2,0]}],r=computeSkinInfluences({vertices:m.positions,bones,maxInfluences:2});assert.equal(r.influences.length,50);assert.ok(r.influences.every(w=>w.length===2&&Math.abs(w.reduce((s,x)=>s+x.weight,0)-1)<1e-12));assert.equal(computeSkinInfluences({vertices:m.positions,bones,maxChecks:1}).status,"budget");
});
test("translation retarget scales offsets from rest not absolute position",()=>{
 const r=retargetTranslations({tracks:[{bone:"a",keys:[{time:0,position:[1,0,0]},{time:1,position:[2,0,0]}]}],mapping:[{source:"a",target:"b",scale:2,parentCompatible:true}],sourceRest:[{id:"a",position:[1,0,0]}],targetRest:[{id:"b",position:[4,0,0]}]});assert.deepEqual(r.tracks[0].keys.map(x=>x.position),[[4,0,0],[6,0,0]]);
});
test("narrative audit reports only conflicting overlapping canonical facts",()=>{
 const facts=[{id:"a",subject:"x",predicate:"home",value:"north",from:0,to:5,canonical:true},{id:"b",subject:"x",predicate:"home",value:"south",from:5,to:null,canonical:true},{id:"c",subject:"x",predicate:"home",value:"west",from:4,to:6,canonical:true},{id:"rumor",subject:"x",predicate:"home",value:"east",from:0,to:null,canonical:false}];
 const r=auditNarrativeFacts({facts});assert.deepEqual(r.conflicts.map(x=>[x.a,x.b]),[["a","c"],["c","b"]]);
});
test("editor undo redo keeps detached snapshots and rejects stale edits",()=>{
 const h=new EditorHistory({hp:4},2);assert.equal(h.apply({expected:0,changes:[{field:"hp",value:8}]}).status,"committed");assert.equal(h.apply({expected:0,changes:[{field:"hp",value:1}]}).status,"stale");h.undo(1);assert.equal(h.view().state.hp,4);h.redo(2);assert.equal(h.view().state.hp,8);h.undo(3);h.apply({expected:4,changes:[{field:"hp",value:9}]});assert.equal(h.redo(5).status,"empty");
});
test("modal hit routing blocks underlying panels even outside modal controls",()=>{
 const controls=[{id:"base",group:"base",x:0,y:0,width:100,height:100,z:0,visible:true,enabled:true},{id:"modal",group:"dialog",x:0,y:0,width:20,height:20,z:1,visible:true,enabled:true}];const r=routePanelHits({controls,points:[{x:10,y:10},{x:50,y:50}],modal:"dialog"});assert.deepEqual(r.hits,["modal",null]);
});
test("seeded notes are deterministic and occupy bounded rhythm duration",()=>{
 const args={scale:[0,2,3,5,7,9,10],roots:[48,48,53,55],beats:16,seed:17},r=generateNotePlan(args);assert.deepEqual(r,generateNotePlan(args));assert.equal(r.notes.length,24);assert.equal(r.steps,64);assert.equal(generateNotePlan({...args,maxNotes:1}).status,"budget");
});
test("original note rendering produces correct WAV header and bounded PCM",()=>{
 const r=synthesizeNotePlan({notes:[{start:0,duration:4,pitch:69,velocity:100}],sampleRate:8000});assert.equal(r.samples,4000);assert.equal(r.wav.length,8044);assert.equal(String.fromCharCode(...r.wav.slice(0,4)),"RIFF");const view=new DataView(r.wav.buffer);assert.equal(view.getUint32(40,true),8000);assert.equal(view.getInt16(44,true),0);assert.ok(r.wav.slice(44).some(n=>n!==0));assert.equal(synthesizeNotePlan({notes:[{start:0,duration:4,pitch:69,velocity:100}],maxSamples:1}).status,"budget");
});
test("OBJ export uses one-based indices and validates topology references",()=>{
 const m=buildLimbMesh(meshArgs),s=exportMeshOBJ({...m,name:"limb"});assert.equal(s.split("\n").filter(x=>x.startsWith("v ")).length,50);assert.equal(s.split("\n").filter(x=>x.startsWith("f ")).length,96);assert.ok(s.includes("f 1 2 17"));
});
test("generated design tournament uses distinct train/holdout seeds and bounded rule audit",()=>{
 const r=runWorkshopDesign();assert.equal(r.designs,9);assert.equal(r.strategies,18);assert.equal(r.trainGames,4896);assert.equal(r.holdoutGames,4896);assert.equal(r.selected.length,6);assert.equal(r.audit.status,"complete");assert.equal(r.audit.states,15);assert.ok(r.selected.every(x=>x.trainScore>=0&&x.trainScore<=1&&x.holdoutScore>=0&&x.holdoutScore<=1));
});
