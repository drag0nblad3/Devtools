import test from "node:test";
import assert from "node:assert/strict";
import {auditWearableDeformation} from "../lib/wearable-deformation-audit.mjs";
import {realizeContactFrame} from "../lib/contact-ik-realization.mjs";
import {commitRegionalDeathEstate,proposeEstateDistribution} from "../lib/regional-estate-handoff.mjs";
import {applyObservedRelationshipEvent,rankObservedOffers} from "../lib/narrative-relationship-handoff.mjs";
import {renderAdaptiveOriginalScore} from "../lib/adaptive-original-score.mjs";
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test("wearable fits rest geometry and follows existing skin oracle",()=>{
 const input={bodyRings:[{y:0,radiusX:.4,radiusZ:.3},{y:1,radiusX:.4,radiusZ:.3}],ease:.05,bones:[{id:"a",start:[0,0,0],end:[0,1,0]}],joints:[{id:"a",pose:I,inverseBind:I}]};
 const rest=auditWearableDeformation(input);assert.equal(rest.status,"complete");assert.ok(rest.metrics.maxDisplacement<1e-9);assert.ok(Math.abs(rest.metrics.maxStretch-1)<1e-9);
 const moved=I.slice();moved[12]=.3;
 const posed=auditWearableDeformation({...input,joints:[{id:"a",pose:moved,inverseBind:I}]});
 assert.ok(Math.abs(posed.metrics.maxDisplacement-.3)<1e-9);assert.ok(Math.abs(posed.metrics.maxStretch-1)<1e-9);
 assert.equal(auditWearableDeformation({...input,maxChecks:1}).status,"budget");
});
test("static support correction followed by two bone IK",()=>{
 const targets=[{limb:"leg",position:[0,0,0],locked:true}],chains=[{limb:"leg",origin:[0,1,0],restJoint:[0,.4,0],restEnd:[0,-.2,0],pole:[0,.5,1],support:true}];
 const r=realizeContactFrame({targets,chains,center:[.55,1,0],supportContacts:[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]],minimumMargin:.05,maxCorrection:.2});
 assert.equal(r.status,"complete");assert.ok(r.shift[0]<-.09);assert.ok(r.poses[0].error<.001);
 assert.equal(realizeContactFrame({targets,chains,center:[0,1,0]}).stable,false);
});
test("death transfers stock into an estate and removes household membership",()=>{
 const state={world:{revision:0,regions:[{id:"r",mode:"individual",revision:0,changedAt:0,totals:{cash:7},roster:[{id:"a",pinned:true,weights:{}},{id:"b",pinned:true,weights:{}}],records:[{id:"a",values:{cash:5}},{id:"b",values:{cash:2}}]}],receipts:[],retired:[]},households:[{id:"h",members:["a","b"],capacity:2}],estates:[]};
 const event={id:"death",kind:"death",memberId:"a"},r=commitRegionalDeathEstate({state,regionId:"r",event,expectedRevision:0,authorize:()=>true});
 assert.equal(r.status,"committed");assert.equal(r.state.world.regions[0].totals.cash,2);assert.deepEqual(r.state.households[0].members,["b"]);assert.equal(r.state.estates[0].goods[0].quantity,5);assert.deepEqual(r.state.world.retired,["a"]);assert.equal(state.world.revision,0);
 const estates=r.state.estates.map(e=>({...e,cleared:true}));const split=proposeEstateDistribution({estates,distribution:{id:"d",estate:estates[0].id,approved:true,heirs:[{id:"b",weight:1}]}});
 assert.equal(split.receipts[0].allocations[0].goods[0].quantity,5);
});
test("observed consequences alter subsequent offers but cannot replay",()=>{
 const state={revision:0,relationships:[],receipts:[]},event={id:"repair",kind:"help",actor:"hero",outcome:"success"},templates=[{id:"friend",kind:"help",outcome:"success",evidence:["known"],priority:0,effects:[{op:"relationship",args:{to:"smith",trust:1,affinity:.5,weight:1}}]}];
 const req={state,event,templates,known:["known"],tick:1,expectedRevision:0,authorize:()=>true};const r=applyObservedRelationshipEvent(req);assert.equal(r.status,"committed");assert.equal(applyObservedRelationshipEvent({...req,state:r.state,expectedRevision:1}).status,"unchanged");
 const base={recipient:"hero",evidence:[],impacts:{duty:0},base:0,trustWeight:1,affinityWeight:0};const ranked=rankObservedOffers({state:r.state,actor:"hero",known:[],motives:[{id:"duty",weight:1}],offers:[{...base,id:"a",sponsor:"other"},{...base,id:"b",sponsor:"smith"}]});assert.equal(ranked.offers[0].id,"b");
 assert.equal(applyObservedRelationshipEvent({...req,authorize:()=>false}).status,"unauthorized");
});
test("adaptive authored motifs use bar-boundary gain and real PCM",()=>{
 const result=renderAdaptiveOriginalScore({motifs:[{id:"pulse",length:4,notes:[{tick:0,duration:4,pitch:60,velocity:.5}]}],sections:[{length:16,layers:[{id:"pulse",choices:["pulse"],transpose:0,gain:1}]}],roll:()=>0,layers:[{id:"pulse",low:0,high:1,gain:1,current:0,fadeTicks:0}],intensity:1,tick:1,beatTicks:1,beatsPerBar:4,bpm:120,instruments:{pulse:{wave:"sine",gain:.25,attack:.05,release:.1}},sampleRate:8000});
 assert.equal(result.status,"complete");assert.deepEqual(result.notes.map(n=>n.tick),[4,8,12]);assert.equal(result.sound.frames,64000);assert.ok(result.sound.peak>0&&result.sound.peak<=.85);assert.ok(result.sound.samples.slice(0,16000).every(x=>x===0));
});
