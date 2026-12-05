import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createRegionGenerationStore} from "../lib/region-generation-store.mjs";
test("multi-region generation root publishes last and backup references immutable earlier region data",()=>{
 const directory=mkdtempSync(join(tmpdir(),"devtools-generation-"));
 try{
  const store=createRegionGenerationStore({directory,baseId:"world-v1",validateRegion:s=>Number.isSafeInteger(s?.mass)&&s.mass>=0});
  assert.equal(store.current().manifest.generation,0);
  assert.equal(store.commit({expected:0,changes:[{id:"a",remove:false,state:{mass:3}},{id:"b",remove:false,state:{mass:4}}]}).status,"committed");
  assert.throws(()=>store.commit({expected:1,changes:[{id:"a",remove:false,state:{mass:5}},{id:"b",remove:false,state:{mass:-1}}]}));
  assert.equal(store.current().manifest.generation,1);assert.equal(store.readRegion("a").state.mass,3);
  assert.equal(store.commit({expected:1,changes:[{id:"a",remove:false,state:{mass:7}}]}).status,"committed");
  assert.equal(store.readRegion("b").generation,1);assert.equal(store.readRegion("a").state.mass,7);
  assert.equal(store.commit({expected:1,changes:[]}).status,"stale");
  writeFileSync(join(directory,"world-root.json"),"corrupt");
  assert.equal(store.current().status,"recovered");assert.equal(store.readRegion("a").state.mass,3);assert.equal(store.readRegion("b").state.mass,4);
  assert.equal(store.commit({expected:1,changes:[{id:"a",remove:false,state:{mass:8}}]}).status,"stage_conflict");
  assert.equal(store.commit({expected:1,changes:[{id:"a",remove:false,state:{mass:7}}]}).status,"committed");
  assert.equal(store.readRegion("a").state.mass,7);
 }finally{rmSync(directory,{recursive:true,force:true})}
});
