import test from "node:test";import assert from "node:assert/strict";
import {thermalErosion} from "../lib/thermal-erosion.mjs";
test("two cells relax by a bounded amount, bedrock limits removal",()=>{
 assert.deepEqual(thermalErosion({width:2,height:1,elevation:[5,1],talus:1,rate:.5}).elevation,[3.5,2.5]);
 const r=thermalErosion({width:2,height:1,elevation:[5,1],bedrock:[4.8,0],talus:0,rate:.5});
 assert.deepEqual(r.elevation,[4.8,1.2000000000000002]);assert.ok(Math.abs(r.residual)<1e-12);
 assert.equal(thermalErosion({width:2,height:1,elevation:[5,1],iterations:2,maxVisits:3}).status,"budget");
});
test("closed-boundary simultaneous transport is deterministic and conservative",()=>{
 for(let seed=0;seed<30;seed++){
  const elevation=Array.from({length:72},(_,i)=>((i*17+seed*13)%31)/3),bedrock=elevation.map(v=>v-.5),spec={width:9,height:8,elevation,bedrock,talus:.4,iterations:20,diagonal:seed%2===0};
  const a=thermalErosion(spec);assert.deepEqual(a,thermalErosion(spec));assert.ok(Math.abs(a.residual)<1e-9);assert.ok(a.elevation.every((v,i)=>v>=bedrock[i]-1e-10));assert.equal(a.visits,1440)
 }
 const flat=thermalErosion({width:2,height:2,elevation:[1,1,1,1],iterations:10});assert.equal(flat.moved,0)
});
