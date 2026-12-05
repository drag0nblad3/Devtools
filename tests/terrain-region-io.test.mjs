import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {createRegionStore} from "../lib/region-save.mjs";
import {parallelMap} from "../lib/parallel-map.mjs";
import generateEnvironmentFeatures from "../lib/environment-feature-worker.mjs";
test("region slots persist independently, recover backup and reject mismatched identity",()=>{
 const directory=mkdtempSync(join(tmpdir(),"devtools-region-"));
 try{
  const opts={directory,baseId:"seed17-v1",regionSize:16},a=createRegionStore(opts);
  assert.equal(a.store([-1,0],[[-1,0,7]],1).status,"stored");
  assert.equal(a.store([0,0],[[1,2,5]],1).status,"stored");
  assert.equal(a.store([-1,0],[[-1,0,9]],2).status,"stored");
  assert.equal(a.load([-1,0]).components[0].state.records[0][2],9);
  assert.throws(()=>a.store([-1,0],[[1,0,9]],3));assert.throws(()=>a.store([-1,0],[[-1,0,3]],2));
  writeFileSync(join(directory,"region_-1_0.json"),"corrupt");
  assert.equal(a.load([-1,0]).status,"recovered");assert.equal(a.load([-1,0]).components[0].state.records[0][2],7);
  assert.equal(a.load([0,0]).components[0].state.records[0][2],5);
  assert.equal(createRegionStore({...opts,baseId:"wrong"}).load([0,0]).status,"incompatible");
 }finally{rmSync(directory,{recursive:true,force:true})}
});
test("environment generation is chunk-order independent and matches real worker execution",async()=>{
 const types=[{id:"tree",field:"sediment",min:0,max:1,probability:.5},{id:"ore",field:"orePotential",min:0,max:1,probability:.1}],common={seed:17,types},a={...common,origin:[-4,0],size:[4,4]},b={...common,origin:[0,0],size:[4,4]};
 const full=generateEnvironmentFeatures({...common,origin:[-4,0],size:[8,4]}),left=generateEnvironmentFeatures(a),right=generateEnvironmentFeatures(b);
 const sorted=x=>x.map(v=>v.id).sort();assert.deepEqual(sorted(full.features),sorted([...left.features,...right.features]));
 const worker=fileURLToPath(new URL("../lib/environment-feature-worker.mjs",import.meta.url)),results=await parallelMap(worker,[b,a],{workers:2});
 assert.deepEqual(results,[{status:"complete",value:right},{status:"complete",value:left}]);
});
