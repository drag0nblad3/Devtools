import test from "node:test";
import assert from "node:assert/strict";
import {applyIntentBatch} from "../lib/rule-intent-batch.mjs";
import {transitionRegion} from "../lib/region-detail-transaction.mjs";
import {findObjectiveRoute} from "../lib/objective-route-feasibility.mjs";
import {composeCharacterSockets} from "../lib/character-socket-placement.mjs";
import {auditPoseClearance} from "../lib/pose-clearance-audit.mjs";
import {buildSheetRows} from "../lib/character-sheet-rows.mjs";
import {buildStyledAssetManifest} from "../lib/styled-asset-manifest.mjs";
import {scheduleDetailChanges} from "../lib/detail-change-queue.mjs";
import {scheduleSynthNotes} from "../lib/note-synth-schedule.mjs";
import {runAdvancedRegionalCycle} from "../examples/advanced-regional-cycle.mjs";
import {renderAdvancedOriginalScore} from "../examples/advanced-original-score.mjs";
import {resolveVisualFamily} from "../lib/visual-family-tokens.mjs";
import {assignStyleParts} from "../lib/style-part-assignment.mjs";
import {deriveMaterialPalette} from "../lib/material-palette-recipes.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const state={hp:5},intent={source:{instance:"i",definition:"d",owner:"a"},rule:"r",op:"hit",args:{amount:2}};
 const opts={state,intents:[intent,intent],handlers:{hit:(s,i)=>({ok:true,state:{hp:s.hp-i.args.amount}})},authorize:()=>true,invariant:s=>s.hp>=0};eq(applyIntentBatch(opts).state,{hp:1});eq(applyIntentBatch({...opts,intents:[intent,intent,intent]}),{status:"invariant_failed",index:2});eq(state.hp,5);
 const aggregate=(records,keys)=>({count:records.length,totals:Object.fromEntries(keys.map(k=>[k,records.reduce((s,r)=>s+r.values[k],0)]))});
 const region={id:"r",revision:0,changedAt:0,mode:"aggregate",totals:{food:5},roster:[{id:"a",pinned:true,weights:{}},{id:"b",pinned:false,weights:{food:1}}],records:[{id:"a",values:{food:2}}]};
 const proposal={id:"r",from:"aggregate",to:"individual",expectedRevision:0,delta:1},allocate=()=>({status:"complete",members:[{id:"a",values:{food:2}},{id:"b",values:{food:3}}]});
 const promoted=transitionRegion({region,proposal,now:1,allocate,aggregate});eq(promoted.region.records.length,2);const demoted=transitionRegion({region:promoted.region,proposal:{...proposal,from:"individual",to:"aggregate",expectedRevision:1,delta:-1},now:2,allocate,aggregate});eq(demoted.region.records,region.records);eq(demoted.region.totals,region.totals);
 const route={start:"a",goal:"c",edges:[{id:"fast",from:"a",to:"c",cost:1,requires:["key"]},{id:"ab",from:"a",to:"b",cost:2,requires:[]},{id:"bc",from:"b",to:"c",cost:3,requires:[]}],capabilities:[]};eq(findObjectiveRoute(route).edges,["ab","bc"]);eq(findObjectiveRoute({...route,capabilities:["key"]}).cost,1);eq(findObjectiveRoute({...route,maxCost:3}).status,"unreachable");
 const q=[0,0,0,1],sock={id:"hand",kind:"grip",position:[1,2,3],rotation:q,scale:2},attachment={id:"tool",socket:"hand",kind:"grip",offset:[1,0,0],rotation:q,scale:.5};eq(composeCharacterSockets({sockets:[sock],attachments:[attachment]}).placements[0],{id:"tool",socket:"hand",position:[3,2,3],rotation:q,scale:1});
 const obs=[{id:"box",min:[0,0,0],max:[1,1,1]}],sample={limb:"foot",tick:1,position:[1.25,.5,.5],radius:.25};eq(auditPoseClearance({samples:[sample],obstacles:obs}).status,"blocked");eq(auditPoseClearance({samples:[{...sample,allow:["box"]}],obstacles:obs}).status,"clear");
 const sheet={sections:[{id:"stats",label:"Stats",fields:[{id:"hp",key:"hp",label:"Health",type:"number",optional:false},{id:"mp",key:"mp",label:"Mana",type:"number",optional:true}]}],values:{hp:5},expanded:["stats"],revision:1};eq(buildSheetRows(sheet).map(r=>r.kind),["section","field"]);eq(buildSheetRows({...sheet,expanded:[]}).length,1);
 const materials=[{id:"m",baseColor:[0,0,1],roughness:.5,metallic:0}];eq(buildStyledAssetManifest({selection:[{role:"head",id:"a"}],assets:[{id:"a",role:"head",mesh:"mesh-a",material:"m"}],materials}).materials,materials);
 const objects=[{id:"up",revision:0,current:0,target:1,cost:2,importance:10,ready:true},{id:"down",revision:0,current:2,target:1,cost:2,importance:1,ready:true}];eq(scheduleDetailChanges({objects,maxSwaps:1,maxCost:2}).changes.map(c=>c.id),["down"]);
 const notes=[{layer:"a",tick:0,duration:4,pitch:69,velocity:.5}],instruments={a:{wave:"sine",gain:.5,attack:.1,release:.2}};const synth=scheduleSynthNotes({notes,ticksPerBeat:4,bpm:120,instruments});eq(synth.layers[0].frequency,440);eq(synth.layers[0].gain,.25);eq(synth.duration,.5);
}
test("stage 4 independent contracts",verify);
test("regional detail cycle conserves stock and pinned individuals",()=>{
 const r=runAdvancedRegionalCycle();
 assert.equal(r.initialFood,r.finalFood);assert.ok(r.transitions>100);assert.ok(r.peakIndividuals<=r.budget);
 assert.ok(r.individualTicks<r.fullDetailTicks/2);assert.deepEqual(runAdvancedRegionalCycle(),r);
 for(let i=1;i<=12;i++){const x=runAdvancedRegionalCycle({ticks:250,regions:i+2,count:i+9,budget:(i+2)+(i+8)});assert.equal(x.initialFood,x.finalFood);assert.ok(x.peakIndividuals<=x.budget)}
});
test("original harmony realizes repeatable nonclipping PCM",()=>{
 const a=renderAdvancedOriginalScore(17),b=renderAdvancedOriginalScore(17);
 assert.equal(a.notes.length,12);assert.equal(a.sound.samples.length,60000);
 assert.deepEqual(a.sound.samples,b.sound.samples);assert.ok(a.sound.peak>0&&a.sound.peak<=.85+1e-6);
 assert.equal(a.sound.samples[0],0);assert.equal(a.sound.samples.at(-1),0);
});
test("visual family, part selection, palette and asset manifest compose",()=>{
 const style=resolveVisualFamily({families:[{id:"base",parent:null,tokens:{trim:"gold"},locked:["trim"]}],id:"base"});
 const selection=assignStyleParts({tokens:style.tokens,roles:["roof"],parts:[{id:"a",role:"roof",requires:{trim:"gold"},weight:1}],roll:()=>0});
 const palette=deriveMaterialPalette({palette:{a:[1,1,0],b:[0,0,0]},recipes:[{id:"gold",a:"a",b:"b",mix:.25,roughness:.3,metallic:.8}]});
 const manifest=buildStyledAssetManifest({selection:selection.parts,assets:[{id:"a",role:"roof",mesh:"roof-mesh",material:"gold"}],materials:palette.materials});
 assert.equal(manifest.status,"complete");assert.deepEqual(manifest.materials[0].baseColor,[.75,.75,0]);
});
