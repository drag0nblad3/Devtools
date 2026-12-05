import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createRegionGenerationStore} from "../lib/region-generation-store.mjs";
import {EcologyRegionClock} from "../lib/ecosystem-region-clock.mjs";
import {initialBiomePatch} from "../lib/ecosystem-biome-step.mjs";
test("committed ecology checkpoints publish with existing region generations and restore exact trajectories",()=>{
 const directory=mkdtempSync(join(tmpdir(),"devtools-ecology-regions-"));
 try{
  const configs={upland:{baseId:"upland-v1",edges:[{from:"a",to:"b",kind:"runoff",rate:.04}],patches:[initialBiomePatch({id:"a",biome:"temperate-forest"}),initialBiomePatch({id:"b",biome:"freshwater-stream"})]},coast:{baseId:"coast-v1",edges:[],patches:[initialBiomePatch({id:"c",biome:"estuary"})]}};
  const clocks=Object.fromEntries(Object.entries(configs).map(([id,c])=>[id,new EcologyRegionClock(c)]));
  const restore=(id,checkpoint)=>EcologyRegionClock.restore({checkpoint,baseId:configs[id].baseId,edges:configs[id].edges});
  const store=createRegionGenerationStore({directory,baseId:"world-v1",validateRegion:(s,id)=>{try{restore(id,s);return true}catch{return false}}});
  for(const c of Object.values(clocks))c.advance();
  clocks.upland.advance({patchBudget:1});
  assert.equal(store.commit({expected:0,changes:Object.entries(clocks).map(([id,c])=>({id,remove:false,state:c.checkpoint()}))}).status,"committed");
  const loaded=Object.fromEntries(Object.keys(clocks).map(id=>[id,restore(id,store.readRegion(id).state)]));
  for(const id of Object.keys(clocks)){assert.deepEqual(loaded[id].snapshot(),clocks[id].snapshot());assert.equal(loaded[id].pending,0);for(let i=0;i<10;i++){loaded[id].advance();clocks[id].advance()}assert.deepEqual(loaded[id].snapshot(),clocks[id].snapshot())}
  assert.equal(store.commit({expected:1,changes:[{id:"upland",remove:false,state:loaded.upland.checkpoint()}]}).status,"committed");
  assert.equal(store.readRegion("coast").generation,1);assert.equal(store.readRegion("upland").state.epoch,11);
 }finally{rmSync(directory,{recursive:true,force:true})}
});
