import test from "node:test";
import assert from "node:assert/strict";
import {buildWearableShell} from "../lib/wearable-shell-geometry.mjs";
import {sampleContactMotion} from "../lib/contact-motion-samples.mjs";
import {commitRegionalLifeLedger} from "../lib/regional-life-ledger.mjs";
import {scoreObservedMotives} from "../lib/observed-motive-ranking.mjs";
import {blendJointWeights} from "../lib/joint-influence-weights.mjs";
import {migrateRegionMember} from "../lib/region-member-migration.mjs";
import {applyRegionLifeEvent} from "../lib/region-life-event.mjs";
import {updateRelationships} from "../lib/relationship-history.mjs";
function verify(){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 const shell=buildWearableShell({rings:[{y:0,radiusX:1,radiusZ:2},{y:2,radiusX:1,radiusZ:2}],segments:8,clearance:.1});
 eq(shell.vertices.length,18);eq(shell.indices.length,48);eq(shell.vertices[0],shell.vertices[8]);eq(shell.uvs[0],[0,0]);eq(shell.uvs[8],[1,0]);eq(shell.normals[0],[1,0,0]);eq(buildWearableShell({rings:[{y:0,radiusX:1,radiusZ:1},{y:1,radiusX:1,radiusZ:1}],maxVertices:1}).status,"budget");
 const anchors=[{id:"a",position:[0,0,0]},{id:"b",position:[2,0,0]}],frames=[{tick:0,contacts:[{limb:"foot",anchor:"a"},{limb:"hand",anchor:"a"}]},{tick:4,contacts:[{limb:"foot",anchor:"b"},{limb:"hand",anchor:"a"}]}];
 const motion=sampleContactMotion({anchors,frames,freeTargets:[],samplesPerInterval:4,lift:1});eq(motion.samples.find(r=>r.tick===2&&r.limb==="foot").position,[1,1,0]);eq(motion.samples.find(r=>r.tick===2&&r.limb==="hand").position,[0,0,0]);eq(motion.samples.length,10);
 const world={revision:0,regions:[{id:"r",revision:0,totals:{food:1},roster:[{id:"old"}]}],receipts:[],retired:[]};
 const apply=({region,event,authorize})=>{const receipt={event:event.id,kind:"birth",memberId:event.memberId,populationDelta:1,quantities:{food:2}};return authorize(receipt)?{status:"committed",region:{...region,revision:1,totals:{food:3},roster:[...region.roster,{id:event.memberId}]},receipt}:{status:"unauthorized"}};
 const input={world,regionId:"r",event:{id:"e",kind:"birth",memberId:"new"},expectedRevision:0,apply,authorize:()=>true};const life=commitRegionalLifeLedger(input);eq(life.world.revision,1);eq(life.world.receipts,["e"]);eq(world.revision,0);eq(commitRegionalLifeLedger({...input,world:life.world,expectedRevision:1}).status,"duplicate");
 const motives={actor:"hero",motives:[{id:"duty",weight:1}],relationships:[{from:"hero",to:"a",trust:.5,affinity:0}],known:["seen"],offers:[{id:"a",recipient:"hero",sponsor:"a",evidence:["seen"],impacts:{duty:.5},base:0,trustWeight:1,affinityWeight:0},{id:"b",recipient:"hero",sponsor:"b",evidence:["secret"],impacts:{duty:1},base:1,trustWeight:0,affinityWeight:0}]};eq(scoreObservedMotives(motives).offers,[{id:"a",score:1}]);eq(scoreObservedMotives({...motives,maxChecks:0}).status,"budget");
}
test("stage 8 portable contracts",verify);
test("wearable geometry and skin influence generation compose",()=>{
 const shell=buildWearableShell({rings:[{y:0,radiusX:.4,radiusZ:.3},{y:.5,radiusX:.35,radiusZ:.25},{y:1,radiusX:.45,radiusZ:.3}],segments:24,clearance:.03});
 const skin=blendJointWeights({vertices:shell.vertices,joints:[{bone:0,position:[0,0,0],radius:1},{bone:1,position:[0,1,0],radius:1}]});
 assert.equal(shell.vertices.length,75);assert.equal(shell.indices.length,288);assert.equal(skin.weights.length,75);
 for(let i=0;i<75;i++){assert.ok(Math.abs(Math.hypot(...shell.normals[i])-1)<1e-9);assert.ok(Math.abs(skin.weights[i].weights.reduce((a,b)=>a+b,0)-1)<1e-9)}
 // Clockwise Godot winding: triangle cross product is opposite outward normal.
 const [a,b,c]=shell.indices.slice(0,3).map(i=>shell.vertices[i]),x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]);
 const cross=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
 assert.ok(cross.reduce((s,v,i)=>s+v*shell.normals[0][i],0)<0);
});
test("world life ledger rejects identity reuse and receipt replay",()=>{
 let world={revision:0,regions:[{id:"r",mode:"aggregate",revision:0,changedAt:0,totals:{food:3},roster:[{id:"parent",pinned:true,weights:{food:1}}],records:[{id:"parent",values:{food:3}}]}],receipts:[],retired:[]};
 const event={id:"birth",kind:"birth",memberId:"child",member:{id:"child",pinned:true,weights:{food:1}},quantities:{food:2}};
 const commit=e=>commitRegionalLifeLedger({world,regionId:"r",event:e,expectedRevision:world.revision,apply:args=>applyRegionLifeEvent({...args,migrate:migrateRegionMember}),authorize:()=>true});
 const born=commit(event);assert.equal(born.status,"committed");world=born.world;assert.equal(commit(event).status,"duplicate");
 const died=commit({id:"death",kind:"death",memberId:"child"});assert.equal(died.status,"committed");world=died.world;
 assert.deepEqual(world.retired,["child"]);assert.equal(world.regions[0].totals.food,3);assert.equal(commit({...event,id:"different"}).status,"identity_used");
});
test("observed relationship changes influence private offer ranking",()=>{
 const relationships=updateRelationships({relationships:[],events:[{id:"help",from:"hero",to:"smith",trust:1,affinity:.5,weight:1}],tick:1}).relationships;
 const base={recipient:"hero",evidence:[],impacts:{duty:.2},base:0,trustWeight:1,affinityWeight:0};
 const r=scoreObservedMotives({actor:"hero",motives:[{id:"duty",weight:1}],offers:[{...base,id:"other",sponsor:"other"},{...base,id:"smith",sponsor:"smith"}],relationships,known:[]});
 assert.deepEqual(r.offers.map(o=>o.id),["smith","other"]);
});
