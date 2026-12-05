import test from "node:test";
import assert from "node:assert/strict";
import {applyRegionLifeEvent} from "../lib/region-life-event.mjs";
import {enumerateContactPoses} from "../lib/contact-pose-candidates.mjs";
import {planNarrativeConsequences} from "../lib/narrative-consequences.mjs";
import {blendJointWeights} from "../lib/joint-influence-weights.mjs";
import {migrateRegionMember} from "../lib/region-member-migration.mjs";
import {transitionRegion} from "../lib/region-detail-transaction.mjs";
import {allocatePopulationQuantities} from "../lib/weighted-population-allocation.mjs";
import {aggregateIndividuals} from "../lib/aggregate-detail-transfer.mjs";
import {planContactSamples} from "../lib/contact-anchor-options.mjs";
import {planContinuousContacts} from "../lib/continuous-contact-plan.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const region={id:"r",revision:0,totals:{food:5}},event={id:"e",kind:"birth",memberId:"new",member:{id:"new",pinned:true,weights:{food:1}},quantities:{food:2}};
 const migrate=({from,to,memberId})=>({status:"committed",from,to:{...to,revision:1},receipt:{memberId,quantities:from.totals}});
 const b=applyRegionLifeEvent({region,event,expectedRevision:0,authorize:()=>true,migrate});eq(b.receipt.populationDelta,1);eq(b.receipt.quantities,{food:2});eq(applyRegionLifeEvent({region,event,expectedRevision:1,authorize:()=>true,migrate}).status,"stale");
 const limbs=[{id:"a",support:true},{id:"b",support:true}],options=[{limb:"a",anchor:"x",cost:1},{limb:"a",anchor:"y",cost:2},{limb:"b",anchor:"x",cost:1},{limb:"b",anchor:null,cost:0}];const p=enumerateContactPoses({limbs,options,minimumSupport:2});eq(p.poses[0].contacts,[{limb:"a",anchor:"y"},{limb:"b",anchor:"x"}]);eq(enumerateContactPoses({limbs,options,minimumSupport:1,maxPoses:1}).status,"pose_limit");
 const c={event:{id:"e",kind:"repair",actor:"hero",outcome:"done"},templates:[{id:"t",kind:"repair",outcome:"done",evidence:["bridge"],priority:1,effects:[{op:"trust",args:{amount:2}}]}],known:["bridge"]};
 const r=planNarrativeConsequences(c);eq(r.intents[0].args,{amount:2});eq(planNarrativeConsequences({...c,alreadyApplied:r.receipts}).intents,[]);eq(planNarrativeConsequences({...c,known:[]}).intents,[]);
 const w=blendJointWeights({vertices:[[0,1,0],[0,10,0]],joints:[{bone:0,position:[0,0,0],radius:2},{bone:1,position:[0,2,0],radius:2}]});eq(w.weights[0],{bones:[0,1,0,0],weights:[.5,.5,0,0]});eq(w.weights[1].bones[0],1);
}
test("stage 7 portable contracts",verify);
test("life events conserve explicit inflows and outflows through mixed detail",()=>{
 let region={id:"r",mode:"aggregate",revision:0,changedAt:0,totals:{food:10},roster:[{id:"parent",pinned:true,weights:{food:1}},{id:"local",pinned:false,weights:{food:1}}],records:[{id:"parent",values:{food:3}}]};
 const apply=(event)=>{const result=applyRegionLifeEvent({region,event,expectedRevision:region.revision,authorize:()=>true,migrate:migrateRegionMember});assert.equal(result.status,"committed");region=result.region;return result.receipt};
 let expected=10;
 for(let i=0;i<100;i++){
  const id="child-"+i;apply({id:"birth-"+i,kind:"birth",memberId:id,member:{id,pinned:false,weights:{food:1}},quantities:{food:2}});expected+=2;
  const refined=transitionRegion({region,proposal:{id:"r",from:"aggregate",to:"individual",expectedRevision:region.revision,delta:2},now:i*2+1,allocate:allocatePopulationQuantities,aggregate:aggregateIndividuals});
  assert.equal(refined.status,"committed");region=refined.region;
  const removed=apply({id:"death-"+i,kind:"death",memberId:id});
  assert.equal(aggregateIndividuals(region.records,["food"]).totals.food,region.totals.food);
  const collapsed=transitionRegion({region,proposal:{id:"r",from:"individual",to:"aggregate",expectedRevision:region.revision,delta:-1},now:i*2+2,allocate:allocatePopulationQuantities,aggregate:aggregateIndividuals});
  assert.equal(collapsed.status,"committed");region=collapsed.region;
  assert.equal(region.records[0].values.food,3);assert.equal(region.roster.length,2);
  expected-=removed.quantities.food;assert.equal(region.totals.food,expected);
 }
});
test("contact observations produce poses and a continuous plan",()=>{
 const limbs=[{id:"left",support:true},{id:"right",support:true}];
 const anchors=[{id:"a",position:[0,0,0],normal:[0,1,0],enabled:true},{id:"b",position:[1,0,0],normal:[0,1,0],enabled:true},{id:"c",position:[2,0,0],normal:[0,1,0],enabled:true}];
 const frames=[0,1].map(tick=>{const options=limbs.flatMap((l,i)=>planContactSamples({limb:l.id,origin:[i+tick,0,0],anchors,reach:1,minNormalY:.5}).options);const p=enumerateContactPoses({limbs,options,minimumSupport:2});assert.equal(p.status,"complete");return {tick,poses:p.poses}});
 const result=planContinuousContacts({frames,limbs,minimumSupport:2,maxChanges:1,switchCost:1});assert.equal(result.status,"complete");assert.equal(result.frames.length,2);
});
