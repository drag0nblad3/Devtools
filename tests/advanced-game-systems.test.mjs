import test from "node:test";
import {compileRuleProgram} from "../lib/declarative-rule-program.mjs";
import {refineAggregate,aggregateIndividuals} from "../lib/aggregate-detail-transfer.mjs";
import {observedStoryThreads} from "../lib/observed-story-threads.mjs";
import {chooseCharacterTraits} from "../lib/constrained-character-traits.mjs";
import {planContactSequence} from "../lib/contact-sequence-plan.mjs";
import {reconcileInterfaceRows} from "../lib/interface-row-reconcile.mjs";
import {resolveVisualFamily} from "../lib/visual-family-tokens.mjs";
import {allocateRenderDetail} from "../lib/render-detail-budget.mjs";
import {arrangeMotifLayers} from "../lib/motif-layer-arrangement.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("mismatch "+JSON.stringify(a)+" != "+JSON.stringify(b))};
 const yes=x=>{if(!x)throw Error("assertion failed")};
 const throws=f=>{let caught=false;try{f()}catch{caught=true}yes(caught)};
 const fact=k=>({fact:k}),lit=v=>({literal:v}),bin=(op,a,b)=>({op,args:[a,b]});
 const config={facts:{hp:"number",enabled:"boolean"},operations:{damage:{amount:"number"}},rules:[{id:"strike",event:"hit",when:bin("and",fact("enabled"),bin("gt",fact("hp"),lit(0))),emit:[{op:"damage",args:{amount:bin("mul",fact("hp"),lit(2))}}]}]};
 const p=compileRuleProgram(config);eq(p.evaluate("hit",{hp:3,enabled:true}).intents,[{rule:"strike",op:"damage",args:{amount:6}}]);eq(p.evaluate("hit",{hp:0,enabled:true}).intents,[]);eq(p.evaluate("hit",{hp:1}).status,"missing_or_invalid_fact");eq(p.evaluate("hit",{hp:1,enabled:true},{maxIntents:0}),{status:"budget",intents:[]});throws(()=>compileRuleProgram({...config,facts:{hp:"string",enabled:"boolean"}}));
 const rows=refineAggregate({count:4,totals:{food:11,cash:6},pinned:[{id:"hero",values:{food:2,cash:0}}],newIds:["c","a","b"]});eq(aggregateIndividuals(rows,["food","cash"]),{count:4,totals:{food:11,cash:6}});eq(rows[1],{id:"a",values:{cash:2,food:3}});throws(()=>refineAggregate({count:1,totals:{food:0},pinned:[{id:"hero",values:{food:1}}],newIds:[]}));
 const observations=[{id:"a",tick:0,kind:"loss",causes:[],salience:1,open:false},{id:"b",tick:2,kind:"request",causes:["a","hidden"],salience:3,open:true}];const story=observedStoryThreads({observations,now:3});eq(story[0].events.map(e=>e.id),["a","b"]);eq(story[0].unobservedCauseCount,1);yes(!JSON.stringify(story).includes("hidden"));yes(observedStoryThreads({observations,now:3,maxDepth:1})[0].truncated);
 const slots=[{id:"body",choices:[{value:"small",weight:1,requires:{}},{value:"large",weight:1,requires:{}}]},{id:"gear",choices:[{value:"armor",weight:1,requires:{body:"large"}}]}];eq(chooseCharacterTraits({slots,roll:()=>0}).traits,{body:"large",gear:"armor"});eq(chooseCharacterTraits({slots,roll:()=>0,maxChecks:1}).status,"budget");
 const anchors=[{id:"a",kind:"foot",position:[0,0,0]},{id:"b",kind:"foot",position:[2,0,0]}],contacts=[{tick:0,kind:"foot",origin:[0,0,0],ideal:[0,0,0]},{tick:1,kind:"foot",origin:[2,0,0],ideal:[2,0,0]}];eq(planContactSequence({contacts,anchors,maxReach:0,maxStep:2}).contacts,[{tick:0,anchor:"a"},{tick:1,anchor:"b"}]);eq(planContactSequence({contacts,anchors,maxReach:0,maxStep:1}).status,"infeasible");
 const before=[{id:"a",revision:0},{id:"b",revision:0},{id:"c",revision:0}],after=[{id:"c",revision:1},{id:"a",revision:0}];eq(reconcileInterfaceRows({before,after,anchor:"b"}),{remove:["b"],insert:[],update:["c"],move:[{id:"c",from:2,to:0},{id:"a",from:0,to:1}],anchor:"c",anchorIndex:0});throws(()=>reconcileInterfaceRows({before:after,after:[{id:"c",revision:0}]}));
 const families=[{id:"root",parent:null,tokens:{ink:"black",trim:"gold"},locked:["ink"]},{id:"child",parent:"root",tokens:{trim:"silver"},locked:[]}];eq(resolveVisualFamily({families,id:"child",variant:{trim:"red"}}).tokens,{ink:"black",trim:"red"});throws(()=>resolveVisualFamily({families,id:"child",variant:{ink:"white"}}));
 const objects=["a","b"].map((id,i)=>({id,importance:2-i,current:0,levels:[{cost:1,quality:0},{cost:3,quality:4}]}));const detail=allocateRenderDetail({objects,budget:4});eq(detail.spent,4);eq(detail.choices.map(r=>r.level),[1,0]);eq(allocateRenderDetail({objects,budget:1}).status,"minimum_over_budget");eq(allocateRenderDetail({objects,budget:4,maxChecks:0}).status,"budget");
 const motifs=[{id:"m",length:2,notes:[{tick:0,duration:1,pitch:60,velocity:0.5}]}],sections=[{length:4,layers:[{id:"lead",choices:["m"],transpose:2,gain:0.5}]}];const arrangement=arrangeMotifLayers({motifs,sections,roll:()=>0});eq(arrangement.notes.map(n=>[n.tick,n.pitch,n.velocity]),[[0,62,0.25],[2,62,0.25]]);eq(arrangeMotifLayers({motifs,sections,roll:()=>0,maxNotes:1}),{status:"budget",notes:[],plan:[]});
}
test('advanced game systems: nine independent contracts',verify);
