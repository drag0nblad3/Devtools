import {test} from "node:test";
import assert from "node:assert/strict";
import {createGeologicalSolids} from "../lib/geological-solids.mjs";
import {sampleGeologicalVoxels} from "../lib/geological-voxels.mjs";
import {prospectResources} from "../lib/resource-prospecting.mjs";
import {extractResources} from "../lib/resource-depletion.mjs";
test("cavities subtract rock and veins only occur inside remaining rock",()=>{
 const g=createGeologicalSolids({surface:()=>10,features:[{id:"c",kind:"cavity",from:[0,0,0],to:[4,0,0],radius:1},{id:"v",kind:"vein",from:[0,0,0],to:[4,0,0],radius:2,material:"gold"}]});
 assert.equal(g.sample([2,0,0]).solid,false);assert.equal(g.sample([2,0,0]).material,null);
 assert.equal(g.sample([2,1.5,0]).material,"gold");assert.equal(g.sample([2,11,0]).solid,false);
});
test("voxel overlaps agree at global lattice coordinates",()=>{
 const g=createGeologicalSolids({surface:(x,z)=>x+z});
 const a=sampleGeologicalVoxels({origin:[-2,0,0],size:[4,3,2],sample:g.sample}),b=sampleGeologicalVoxels({origin:[0,0,0],size:[4,3,2],sample:g.sample});
 for(let z=0;z<2;z++)for(let y=0;y<3;y++)for(let x=0;x<2;x++)assert.equal(a.distance[z*12+y*4+x+2],b.distance[z*12+y*4+x]);
 assert.equal(sampleGeologicalVoxels({origin:[0,0,0],size:[10,10,10],sample:g.sample,maxSamples:10}).status,"budget");
});
test("prospecting is repeatable and hides deposit identities",()=>{
 const opts={deposits:[{id:"secret",resource:"gold",at:[0,0,0],quantity:10},{id:"far",resource:"tin",at:[20,0,0],quantity:20}],point:[0,0,0],radius:5,noise:0};
 const a=prospectResources(opts);assert.deepEqual(a.readings,[{resource:"gold",signal:10}]);assert.deepEqual(a,prospectResources(opts));
});
test("extraction cannot overdraw and leaves original stock unchanged",()=>{
 const deposits=[{id:"a",quantity:10}],r=extractResources({deposits,requests:[{id:"1",deposit:"a",amount:7},{id:"2",deposit:"a",amount:8},{id:"3",deposit:"b",amount:1}]});
 assert.equal(r.deposits[0].quantity,0);assert.deepEqual(r.receipts.map(x=>x.extracted),[7,3,0]);assert.equal(deposits[0].quantity,10);
});
