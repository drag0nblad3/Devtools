import test from "node:test";
import assert from "node:assert/strict";
import {partitionRuleSources} from "../lib/rule-source-partition.mjs";
import {planDetailTransitions} from "../lib/detail-transition-policy.mjs";
import {proposeStoryObjectives} from "../lib/story-objective-proposals.mjs";
import {fitCharacterEquipment} from "../lib/character-equipment-fit.mjs";
import {scheduleLimbContacts} from "../lib/limb-contact-schedule.mjs";
import {placeInventoryGrid} from "../lib/inventory-grid-placement.mjs";
import {assignStyleParts} from "../lib/style-part-assignment.mjs";
import {adjustQualityBudget} from "../lib/quality-budget-feedback.mjs";
import {planHarmonicProgression} from "../lib/harmonic-progression-plan.mjs";
import {compileEventRuleProgram,loadEventRuleProgram} from "../lib/event-rule-program.mjs";
import {refineAggregate,aggregateIndividuals} from "../lib/aggregate-detail-transfer.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const fail=f=>{let threw=false;try{f()}catch{threw=true}if(!threw)throw Error("expected rejection")};
 const source={facts:{hp:"number",mana:"number"},operations:{damage:{n:"number"}},rules:[{id:"a",event:"hit",emit:[{op:"damage",args:{n:{fact:"hp"}}}]},{id:"b",event:"cast",emit:[{op:"damage",args:{n:{fact:"mana"}}}]}]};
 const packet=partitionRuleSources(source);eq(packet.events.map(e=>[e.event,Object.keys(e.program.facts)]),[["cast",["mana"]],["hit",["hp"]]]);eq(JSON.parse(JSON.stringify(packet)),packet);fail(()=>partitionRuleSources({...source,rules:[{...source.rules[0],when:{fact:"unknown"}}]}));
 const base={count:10,pinned:1,revision:0,changedAt:0,cooldown:2,enter:5,exit:3};
 const regions=[{...base,id:"old",mode:"individual",importance:1},{...base,id:"near",mode:"aggregate",importance:8}];
 const transition=planDetailTransitions({regions,now:3,individualBudget:11});eq(transition.changes.map(c=>[c.id,c.to]),[["old","aggregate"],["near","individual"]]);eq(transition.spent,11);eq(planDetailTransitions({regions,now:1,individualBudget:2}).status,"over_budget");
 const threads=[{anchor:"b",events:[{id:"a",kind:"loss"},{id:"b",kind:"request"}]}],templates=[{id:"repair",anchorKind:"request",requiresKinds:["loss"],requiresCapabilities:["build"],action:"restore",priority:3}];const props=proposeStoryObjectives({threads,templates,capabilities:["build"]});eq(props[0].evidence,["a","b"]);eq(proposeStoryObjectives({threads,templates,capabilities:[]}),[]);eq(proposeStoryObjectives({threads,templates,capabilities:["build"],existing:[props[0].id]}),[]);
 const items=[{id:"sword",requires:{size:"large"},uses:[{slot:"hand",amount:2}],priority:2},{id:"shield",requires:{},uses:[{slot:"hand",amount:1}],priority:1}];eq(fitCharacterEquipment({body:{size:"large"},items,slots:[{id:"hand",capacity:2}]}).equipped,["sword"]);eq(fitCharacterEquipment({body:{size:"small"},items,slots:[{id:"hand",capacity:2}]}).equipped,["shield"]);
 const limbs=[{id:"a",support:true},{id:"b",support:true}],options=[{limb:"a",anchor:"x",cost:0},{limb:"a",anchor:"y",cost:1},{limb:"b",anchor:"x",cost:0},{limb:"b",anchor:null,cost:0}];const contact=scheduleLimbContacts({limbs,frames:[{tick:0,options}],minimumSupport:2});eq(contact.frames[0].contacts,[{limb:"a",anchor:"y"},{limb:"b",anchor:"x"}]);eq(scheduleLimbContacts({limbs,frames:[{tick:0,options}],minimumSupport:2,maxChecks:1}).status,"budget");
 const grid={width:4,height:3,items:[{id:"a",x:0,y:0,w:2,h:1},{id:"b",x:2,y:0,w:1,h:1}],blocked:[{x:3,y:2}]},candidate={id:"a",x:1,y:0,w:2,h:1,revision:1,expectedRevision:1};eq(placeInventoryGrid({...grid,candidate}),{status:"occupied",conflicts:["b"]});eq(placeInventoryGrid({...grid,candidate:{...candidate,x:0,y:1,w:1,h:2}}).status,"proposed");eq(placeInventoryGrid({...grid,candidate:{...candidate,expectedRevision:0}}).status,"stale");
 const style={tokens:{ink:"black"},roles:["roof"],parts:[{id:"a",role:"roof",requires:{ink:"red"},weight:1},{id:"b",role:"roof",requires:{ink:"black"},weight:1}],roll:()=>0};eq(assignStyleParts(style).parts,[{role:"roof",id:"b"}]);eq(assignStyleParts({...style,tokens:{ink:"blue"}}).status,"infeasible");
 const quality={current:100,min:50,max:150,step:10,targetMs:16,deadbandMs:2};eq(adjustQualityBudget({...quality,samples:Array(20).fill(20)}).budget,90);eq(adjustQualityBudget({...quality,samples:Array(20).fill(13)}).budget,110);eq(adjustQualityBudget({...quality,samples:[25]}).status,"insufficient");
 const harmony={chords:[{id:"a",pitches:[0,4,7]},{id:"b",pitches:[5,9,0]},{id:"dead",pitches:[2]}],transitions:[{from:"a",to:"dead",weight:10},{from:"a",to:"b",weight:1},{from:"b",to:"a",weight:1}],start:"a",length:4,roll:()=>0};eq(planHarmonicProgression(harmony).chords.map(c=>c.id),["a","b","a","b"]);eq(planHarmonicProgression({...harmony,start:"dead"}).status,"infeasible");
}
test("stage 2 independent tools",verify);
test("event-specific rule program roundtrip and typed validation",()=>{
 const source={facts:{hp:"number",mana:"number"},operations:{damage:{n:"number"}},rules:[{id:"a",event:"hit",emit:[{op:"damage",args:{n:{fact:"hp"}}}]},{id:"b",event:"cast",emit:[{op:"damage",args:{n:{fact:"mana"}}}]}]};
 const p=compileEventRuleProgram(source),loaded=loadEventRuleProgram(JSON.parse(JSON.stringify(p.packet())));
 assert.deepEqual(loaded.packet(),p.packet());
 assert.deepEqual(loaded.evaluate("hit",{hp:3}),{status:"complete",intents:[{rule:"a",op:"damage",args:{n:3}}]});
 assert.equal(loaded.evaluate("cast",{hp:3}).status,"missing_or_invalid_fact");
 assert.throws(()=>compileEventRuleProgram({...source,facts:{hp:"string",mana:"number"}}));
});
test("detail roundtrip conservation across 100 count and resource variations",()=>{
 for(let count=1;count<=100;count++){
  const totals={food:count*7+3,cash:count*count},pinned=[{id:"hero",values:count===1?totals:{food:1,cash:0}}],newIds=Array.from({length:count-1},(_,i)=>"unit-"+i);
  const rows=refineAggregate({count,totals,pinned,newIds});
  assert.deepEqual(aggregateIndividuals(rows,["food","cash"]),{count,totals});
  assert.deepEqual(rows[0].values,pinned[0].values);
 }
});
