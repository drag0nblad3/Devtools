import test from "node:test";
import assert from "node:assert/strict";
import {bindOwnedRuleIntents} from "../lib/owned-rule-intents.mjs";
import {allocatePopulationQuantities} from "../lib/weighted-population-allocation.mjs";
import {advanceObservedObjective} from "../lib/observed-objective-lifecycle.mjs";
import {planWearableLayers} from "../lib/wearable-layer-plan.mjs";
import {planContinuousContacts} from "../lib/continuous-contact-plan.mjs";
import {commitInventoryPlacement} from "../lib/inventory-placement-commit.mjs";
import {deriveMaterialPalette} from "../lib/material-palette-recipes.mjs";
import {selectImpostorView} from "../lib/impostor-view-selection.mjs";
import {voiceChordSequence} from "../lib/chord-voice-leading.mjs";
import {compileEventRuleProgram} from "../lib/event-rule-program.mjs";
import {placeInventoryGrid} from "../lib/inventory-grid-placement.mjs";
import {aggregateIndividuals} from "../lib/aggregate-detail-transfer.mjs";
import {ActionSession} from "../lib/action-session.mjs";
import {planHarmonicProgression} from "../lib/harmonic-progression-plan.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const sources=[{instance:"b",definition:"d",owner:"hero",active:true},{instance:"a",definition:"d",owner:"hero",active:true},{instance:"secret",definition:"d",owner:"other",active:true}];
 const ctx={sources,owner:"hero",event:"hit",contextFor:s=>({amount:s.instance==="a"?1:2}),evaluate:(d,e,c)=>({status:"complete",intents:[{rule:"r",op:"damage",args:{amount:c.amount}}]})};
 eq(bindOwnedRuleIntents(ctx).intents.map(i=>[i.source.instance,i.args.amount]),[["a",1],["b",2]]);eq(bindOwnedRuleIntents({...ctx,maxIntents:1}).intents,[]);eq(bindOwnedRuleIntents({...ctx,contextFor:s=>s.instance==="b"?null:{amount:1}}).status,"unbound");
 for(let total=1;total<=100;total++){const members=[{id:"hero",fixed:{food:1},weights:{}},{id:"a",fixed:{},weights:{food:2}},{id:"b",fixed:{},weights:{food:5}}],r=allocatePopulationQuantities({totals:{food:total},members});eq(r.members.reduce((s,m)=>s+m.values.food,0),total);eq(r.members.find(m=>m.id==="hero").values.food,1)}
 const big=allocatePopulationQuantities({totals:{food:Number.MAX_SAFE_INTEGER},members:[{id:"a",fixed:{},weights:{food:Number.MAX_SAFE_INTEGER}},{id:"b",fixed:{},weights:{food:Number.MAX_SAFE_INTEGER}}]});eq(big.members[0].values.food,4503599627370496);eq(big.members[1].values.food,4503599627370495);
 const objective={id:"quest",owner:"hero",status:"active",revision:0,progress:0,required:3,kind:"repair",startedAt:1,deadline:5,receipts:[]},event={id:"e1",owner:"hero",kind:"repair",tick:2,amount:2},request={objective,event,now:2,expectedRevision:0,authorize:()=>true};
 const a=advanceObservedObjective(request);eq(a.objective.progress,2);eq(advanceObservedObjective({...request,objective:a.objective,expectedRevision:1}).status,"duplicate");eq(advanceObservedObjective({...request,objective:a.objective,expectedRevision:1,event:{...event,id:"e2"}}).objective.status,"completed");eq(advanceObservedObjective({...request,now:6,event:null}).objective.status,"expired");eq(advanceObservedObjective({...request,authorize:()=>false}).status,"unauthorized");
 const regions=[{id:"torso",maxThickness:4,maxLayer:3}],items=[{id:"shirt",layer:0,priority:5,coverage:[{region:"torso",thickness:1}]},{id:"coat",layer:2,priority:3,coverage:[{region:"torso",thickness:3}]},{id:"plate",layer:1,priority:1,coverage:[{region:"torso",thickness:2}]}];eq(planWearableLayers({items,regions}).selected,[{id:"shirt",layer:0},{id:"coat",layer:2}]);
 const limbs=[{id:"left",support:true},{id:"right",support:true}],pose=(id,left,right,cost)=>({id,cost,contacts:[{limb:"left",anchor:left},{limb:"right",anchor:right}]}),frames=[{tick:1,poses:[pose("a","x","y",0),pose("b","x","z",2)]},{tick:2,poses:[pose("c","q","z",0)]}];eq(planContinuousContacts({frames,limbs,minimumSupport:2,maxChanges:1}).frames.map(f=>f.pose),["b","c"]);eq(planContinuousContacts({frames,limbs,minimumSupport:2,maxChanges:0}).status,"infeasible");
 const state={revision:2,width:4,height:4,blocked:[],items:[{id:"a",x:0,y:0,w:2,h:1,rotatable:true}]},command={id:"a",x:2,y:1,rotate:true,expectedRevision:2},preview=({candidate:c})=>({status:"proposed",expectedRevision:c.expectedRevision,placement:c});const result=commitInventoryPlacement({state,command,preview,authorize:()=>true});eq(result.state.items[0],{id:"a",x:2,y:1,w:1,h:2,rotatable:true});eq(state.revision,2);eq(commitInventoryPlacement({state,command:{...command,expectedRevision:1},preview,authorize:()=>true}).status,"stale");
 const mat=deriveMaterialPalette({palette:{dark:[0,0,0],light:[1,1,1]},recipes:[{id:"trim",a:"dark",b:"light",mix:.25,roughness:.5,metallic:0},{id:"shine",a:"trim",b:"light",mix:.5,roughness:.2,metallic:1}]});eq(mat.materials[1].baseColor,[.625,.625,.625]);
 const views=[{id:"x",direction:[1,0,0]},{id:"z",direction:[0,0,1]}];eq(selectImpostorView({direction:[1,0,1.1],views,current:"x",hysteresis:.2}).id,"x");eq(selectImpostorView({direction:[0,0,1],views,current:"x",hysteresis:.2}).id,"z");
 const chords=[[0,4,7],[0,5,9]],ranges=[{min:48,max:60},{min:52,max:65},{min:55,max:69}],v=voiceChordSequence({chords,ranges,initial:[48,52,55]});eq(v.voicings,[[48,52,55],[48,53,57]]);eq(v.cost,3);eq(voiceChordSequence({chords,ranges,maxChecks:1}).status,"budget");
}
test("stage 3 independent contracts",verify);
test("owned rule compilation through authoritative action session",()=>{
 const program=compileEventRuleProgram({facts:{strength:"number"},operations:{damage:{amount:"number"}},rules:[{id:"r",event:"hit",emit:[{op:"damage",args:{amount:{fact:"strength"}}}]}]});
 const adapter={id:"advanced-test",version:1,invariant:s=>Number.isSafeInteger(s.hp)&&s.hp>=0,validate:(s,c)=>({legal:c.kind==="hit"&&s.hp>0}),apply:(s,c)=>{
  const result=bindOwnedRuleIntents({sources:[{instance:"weapon",definition:"d",owner:"hero",active:true}],owner:"hero",event:"hit",contextFor:()=>({strength:3}),evaluate:(d,e,ctx,o)=>program.evaluate(e,ctx,o)});
  assert.equal(result.status,"complete");assert.equal(result.intents[0].source.instance,"weapon");
  return {state:{hp:Math.max(0,s.hp-result.intents[0].args.amount)},events:result.intents,revealed:false,reversible:true};
 }};
 const session=new ActionSession(adapter,{hp:8});const command={kind:"hit"},p=session.preview(command);
 assert.equal(session.commit(command,{preview:p}).status,"committed");assert.equal(session.view().hp,5);
 assert.equal(session.undo().status,"undone");assert.equal(session.view().hp,8);
});
test("inventory commits use real occupancy validation and authoritative dimensions",()=>{
 const state={revision:0,width:4,height:4,blocked:[{x:3,y:3}],items:[{id:"a",x:0,y:0,w:2,h:1,rotatable:true},{id:"b",x:2,y:0,w:1,h:1,rotatable:false}]};
 const request={state,command:{id:"a",x:1,y:0,rotate:false,expectedRevision:0},preview:placeInventoryGrid,authorize:()=>true};
 assert.equal(commitInventoryPlacement(request).status,"occupied");
 const next=commitInventoryPlacement({...request,command:{...request.command,x:1,y:1,rotate:true}});
 assert.equal(next.status,"committed");assert.equal(next.state.revision,1);assert.equal(placeInventoryGrid(next.state).status,"valid");
 assert.equal(commitInventoryPlacement({...request,state:next.state}).status,"stale");assert.equal(state.revision,0);
});
test("weighted refinement and aggregation preserve quantities and identities",()=>{
 const totals={food:131,cash:99},members=Array.from({length:10},(_,i)=>({id:"unit-"+i,fixed:i===0?{food:9,cash:7}:{},weights:{food:i,cash:10-i}}));
 const refined=allocatePopulationQuantities({totals,members});
 assert.equal(refined.status,"complete");assert.deepEqual(aggregateIndividuals(refined.members,["food","cash"]),{count:10,totals});assert.deepEqual(refined.members[0].values,{cash:7,food:9});
});
test("harmonic graph and voice leading compose",()=>{
 const chords=[{id:"a",pitches:[0,4,7]},{id:"b",pitches:[0,5,9]}];
 const p=planHarmonicProgression({chords,transitions:[{from:"a",to:"b",weight:1},{from:"b",to:"a",weight:1}],start:"a",length:3,roll:()=>0});
 const voiced=voiceChordSequence({chords:p.chords.map(c=>c.pitches),ranges:[{min:48,max:60},{min:52,max:65},{min:55,max:69}],initial:[48,52,55]});
 assert.deepEqual(voiced.voicings,[[48,52,55],[48,53,57],[48,52,55]]);assert.equal(voiced.cost,6);
});
