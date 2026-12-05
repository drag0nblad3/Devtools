import {test} from "node:test";
import assert from "node:assert/strict";
import {composeContentLayers,publishContentLayers} from "../lib/content-layers.mjs";
import {ContentRegistry} from "../lib/content-registry.mjs";
import {planAssetResidency} from "../lib/asset-residency-plan.mjs";
import {FrameSpikeRecorder} from "../lib/frame-spike-recorder.mjs";
import {contentImpact} from "../lib/content-impact.mjs";
import {auditInputBindings} from "../lib/input-binding-audit.mjs";
import {searchCommands} from "../lib/command-search.mjs";
const base=[{type:"item",records:[{id:"sword",damage:2},{id:"shield",damage:0}]},{type:"enemy",records:[{id:"guard",weapon:"sword"}]}];
const schemas=[{type:"item",fields:{damage:{type:"integer",min:0}}},{type:"enemy",fields:{weapon:{type:"ref",target:"item"}}}];
test("ordered overlays provide detached provenance and reject competing origins",()=>{
 const layers=[{id:"balance",operations:[{type:"item",id:"sword",kind:"replace",record:{id:"sword",damage:3},expectedOrigin:"base"}]},{id:"expansion",operations:[{type:"item",id:"axe",kind:"add",record:{id:"axe",damage:4}}]}];
 const r=composeContentLayers({groups:base,layers});assert.equal(r.status,"composed");assert.equal(r.groups.find(g=>g.type==="item").records.find(i=>i.id==="sword").damage,3);assert.equal(r.provenance.find(x=>x.id==="sword").origin,"balance");assert.equal(base[0].records[0].damage,2);
 const conflict=composeContentLayers({groups:base,layers:[...layers,{id:"old-patch",operations:[{type:"item",id:"sword",kind:"remove",expectedOrigin:"base"}]}]});assert.equal(conflict.reason,"origin_mismatch");
});
test("registry validates all composed references before publishing; stale revision rejected",()=>{
 const registry=new ContentRegistry(schemas);assert.equal(registry.replace(base).status,"published");
 const before=registry.snapshot(),bad=publishContentLayers({registry,expectedRevision:1,groups:base,layers:[{id:"remove",operations:[{type:"item",id:"sword",kind:"remove"}]}]});assert.equal(bad.status,"invalid");assert.deepEqual(registry.snapshot(),before);
 const good=publishContentLayers({registry,expectedRevision:1,groups:base,layers:[{id:"rework",operations:[{type:"item",id:"sword",kind:"replace",record:{id:"sword",damage:4}}]}]});assert.equal(good.status,"published");assert.equal(registry.get("item","sword").damage,4);assert.equal(publishContentLayers({registry,expectedRevision:1,groups:base,layers:[]}).status,"stale");
});
const assets=[{id:"texture",bytes:4},{id:"mesh",bytes:6,dependencies:["texture"]},{id:"enemy",bytes:3,dependencies:["mesh"]},{id:"hero",bytes:4,dependencies:["mesh"]},{id:"old",bytes:2,dependencies:["texture"]},{id:"old-scene",bytes:1,dependencies:["old"]}];
test("asset residency counts shared dependencies once, preserves required closure and orders evictions",()=>{
 const r=planAssetResidency({assets,requests:[{id:"hero",required:true},{id:"enemy",priority:5}],resident:["old-scene","old","texture"],capacity:17});
 assert.equal(r.status,"planned");assert.equal(r.bytes,17);assert.deepEqual(r.keep,["texture"]);assert.deepEqual(r.load,["mesh","enemy","hero"]);assert.deepEqual(r.evict,["old-scene","old"]);
 assert.deepEqual(r,planAssetResidency({assets:[...assets].reverse(),requests:[{id:"enemy",priority:5},{id:"hero",required:true}],resident:["texture","old","old-scene"],capacity:17}));
});
test("asset residency defers optional groups atomically and rejects cycles, required overflow and budget",()=>{
 const request=[{id:"hero",required:true},{id:"enemy"}];const r=planAssetResidency({assets,requests:request,capacity:14});assert.equal(r.status,"planned");assert.equal(r.bytes,14);assert.equal(r.deferred[0].id,"enemy");assert.ok(!r.load.includes("enemy"));assert.equal(planAssetResidency({assets,requests:request,capacity:13}).status,"required_overflow");
 assert.equal(planAssetResidency({assets:[{id:"a",bytes:1,dependencies:["b"]},{id:"b",bytes:1,dependencies:["a"]}],requests:[],capacity:10}).status,"cycle");assert.equal(planAssetResidency({assets,requests:request,capacity:17,maxVisits:1}).status,"budget");
});
test("frame recorder preserves recent percentiles and longer-lived spike evidence",()=>{
 const r=new FrameSpikeRecorder({capacity:3,spikeCapacity:2,budgetMs:16});
 r.record({frame:0,duration:40,phases:{loading:30,render:5},context:{scene:"town"}});r.record({frame:1,duration:18,phases:{render:15}});for(let i=2;i<6;i++)r.record({frame:i,duration:10,phases:{render:8}});
 const report=r.report();assert.equal(report.p95,10);assert.equal(report.spikesRecorded,2);assert.equal(report.spikesRetained,2);assert.equal(report.spikePhases[0].name,"loading");assert.equal(report.spikes[0].unattributed,5);
 report.spikes[0].phases.loading=0;assert.equal(r.report().spikes[0].phases.loading,30);
 assert.throws(()=>r.record({frame:6,duration:10,phases:{a:8,b:5}}));r.record({frame:6,duration:22,phases:{ai:20}});assert.equal(r.report().spikes[0].frame,1);
});
const commands=[{id:"save",title:"Save Game",aliases:["store progress"],requires:["session"]},{id:"load",title:"Load Game"},{id:"spawn",title:"Spawn Enemy",requires:["debug"]},{id:"settings",title:"Settings"}];
test("command palette ranks exact, alias, prefix and recent commands without executing",()=>{
 assert.equal(searchCommands({commands,query:"save game",context:["session"]})[0].id,"save");assert.equal(searchCommands({commands,query:"store",context:["session"]})[0].id,"save");assert.equal(searchCommands({commands,query:"set"})[0].id,"settings");assert.equal(searchCommands({commands,query:"",recent:["load"]})[0].id,"load");
 assert.equal(searchCommands({commands,query:"spawn"}).length,0);const disabled=searchCommands({commands,query:"spawn",includeDisabled:true})[0];assert.equal(disabled.enabled,false);assert.deepEqual(disabled.missing,["debug"]);
});

test("content impact follows aliases and transitive references without mutating registry",()=>{
 const registry=new ContentRegistry([...schemas,{type:"level",fields:{boss:{type:"ref",target:"enemy"}}}]);
 assert.equal(registry.replace([base[0],{type:"enemy",records:[{id:"guard",weapon:"oldSword"}]},{type:"level",records:[{id:"tower",boss:"guard"}]}],{aliases:[{type:"item",from:"oldSword",to:"sword"}]}).status,"published");
 const before=registry.snapshot(),r=contentImpact({registry,changed:[{type:"item",id:"oldSword"}]});
 assert.deepEqual(r.affected.map(x=>[x.id,x.distance]),[["guard",1],["tower",2]]);assert.equal(r.affected[0].via.referencedAs,"oldSword");assert.equal(r.roots[0].id,"sword");assert.deepEqual(registry.snapshot(),before);assert.equal(contentImpact({registry,changed:[{type:"item",id:"sword"}],maxVisits:0}).status,"budget");
});
test("input audit distinguishes exclusive contexts, exact modifiers and required device coverage",()=>{
 const contexts=["battle","menu","global"],bindings=[{id:"attack",action:"attack",context:"battle",device:"keyboard",control:"KeyA"},{id:"accept",action:"accept",context:"menu",device:"keyboard",control:"KeyA"},{id:"altAttack",action:"attack",context:"battle",device:"keyboard",control:"KeyA",modifiers:["Shift"]},{id:"save",action:"save",context:"global",device:"keyboard",control:"KeyA"}];
 const r=auditInputBindings({contexts,bindings,coactive:[["battle","global"],["menu","global"]],required:[{context:"battle",action:"attack",device:"gamepad"}]});
 assert.equal(r.total,2);assert.equal(r.missing.length,1);assert.equal(r.ok,false);assert.equal(auditInputBindings({contexts,bindings,coactive:[]}).ok,true);assert.equal(auditInputBindings({contexts,bindings,maxChecks:0}).status,"budget");
});
