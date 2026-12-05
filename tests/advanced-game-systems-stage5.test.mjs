import test from "node:test";
import assert from "node:assert/strict";
import {updateRegionStock} from "../lib/region-stock-update.mjs";
import {planContactSamples} from "../lib/contact-anchor-options.mjs";
import {planEventMusicCue} from "../lib/event-music-cue.mjs";
import {runPersistentRegion} from "../examples/advanced-persistent-region.mjs";
import {runRulesStory} from "../examples/advanced-rules-story.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const agg=(r,k)=>({count:r.length,totals:Object.fromEntries(k.map(x=>[x,r.reduce((s,a)=>s+a.values[x],0)]))});
 const region={mode:"aggregate",revision:0,totals:{food:8},roster:[{id:"hero",pinned:true,weights:{}},{id:"b",pinned:false,weights:{food:1}}],records:[{id:"hero",values:{food:2}}]};
 const input={region,key:"food",delta:-3,expectedRevision:0,allocate:()=>{throw Error("unexpected allocation")},aggregate:agg};
 eq(updateRegionStock(input).region.totals,{food:5});eq(updateRegionStock({...input,delta:-7}).status,"pinned_floor");eq(updateRegionStock({...input,expectedRevision:1}).status,"stale");eq(region.totals.food,8);
 const anchors=[{id:"floor",position:[1,0,0],normal:[0,1,0],enabled:true},{id:"wall",position:[0,0,1],normal:[1,0,0],enabled:true},{id:"far",position:[3,0,0],normal:[0,1,0],enabled:true}];
 eq(planContactSamples({limb:"foot",origin:[0,0,0],anchors,reach:2,minNormalY:.5}).options,[{limb:"foot",anchor:"floor",cost:1}]);
 eq(planContactSamples({limb:"foot",origin:[0,0,0],anchors,reach:2,maxChecks:1}).status,"budget");
 const cue={tick:5,barTicks:4,current:{cue:"calm",startedAt:4},allowed:["calm","danger"],requests:[{id:"event",cue:"danger",priority:1,tick:5,expires:12}],minHoldBars:2};
 eq(planEventMusicCue(cue),{status:"proposed",cue:"danger",request:"event",at:12});eq(planEventMusicCue({...cue,requests:[{...cue.requests[0],expires:11}]}).status,"hold");
}
test("stage 5 portable contracts",verify);
test("changing regional stock survives save and restore",()=>{
 for(let seed=1;seed<=8;seed++){
  const r=runPersistentRegion({ticks:250,seed,split:73});
  assert.deepEqual(r.restored,r.direct);
  assert.equal(r.restored.transitions,25);
  assert.equal(r.restored.region.totals.food,100+r.restored.produced-r.restored.consumed);
  assert.equal(r.restored.region.records.find(x=>x.id==="unit-0").values.food,5);
 }
});
test("compiled rules and observed objectives compose under authoritative undo",()=>{
 const r=runRulesStory();
 assert.equal(r.first.status,"committed");assert.equal(r.second.status,"committed");
 assert.equal(r.complete.objective.status,"completed");assert.equal(r.complete.material,0);
 assert.equal(r.undo.status,"undone");assert.equal(r.undone.objective.status,"active");
 assert.equal(r.undone.material,2);assert.equal(r.undone.objective.progress,2);
});
