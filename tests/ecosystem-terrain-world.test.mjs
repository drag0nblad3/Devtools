import {test} from "node:test";
import assert from "node:assert/strict";
import {layoutEcologicalTerrain} from "../lib/ecosystem-terrain-layout.mjs";
import {terrainBiomeProfile} from "../lib/ecosystem-terrain-profile.mjs";
import {observeBiomeTransition,convertBiomePatch} from "../lib/ecosystem-biome-transition.mjs";
import {initialBiomePatch,stepBiomePatch,biomeStockTotal} from "../lib/ecosystem-biome-step.mjs";
import {ecologicalLandUse,landUseCorridors} from "../lib/ecosystem-land-use.mjs";
import {simulateTerrainEcology} from "../examples/terrain-ecology-world.mjs";
const near=(a,b=0)=>assert.ok(Math.abs(a-b)<1e-7,a+" != "+b);
test("ocean connectivity distinguishes inland depressions from marine water",()=>{
 const w=7,h=5,elevation=Array.from({length:w*h},(_,i)=>i%w===0?-20:20);
 elevation[2*w+4]=-10;
 const r=layoutEcologicalTerrain({width:w,height:h,elevation,lakeDepth:5,wetlandDepth:1,streamThreshold:1000});
 assert.equal(r.seaCells,h);assert.equal(r.cells[2*w+4].marine,false);assert.equal(r.cells[2*w+4].biome,"temperate-lake");near(r.flowResidual);
 assert.ok(r.edges.every(e=>e.from!==e.to));assert.equal(layoutEcologicalTerrain({width:w,height:h,elevation,maxCells:2}).status,"budget");
});
test("climate responds to elevation and windward rainfall without global normalization",()=>{
 const elevation=[0,0,1800,1800,100,100,0,0,1800,1800,100,100],opts={width:6,height:2,elevation,baseRain:8,latitudeNorth:30,latitudeSouth:30,streamThreshold:1000};
 const east=layoutEcologicalTerrain(opts),west=layoutEcologicalTerrain({...opts,wind:"west"});
 assert.ok(east.cells[2].temperature<east.cells[1].temperature);assert.ok(east.cells[2].rain>east.cells[1].rain);assert.ok(east.cells[4].rain<west.cells[4].rain);
 const c=east.cells[2],p=terrainBiomeProfile({cell:c});near(p.temperature,c.temperature);if(!c.aquatic)near(p.rain,c.rain);
});
test("runoff corridor reaches the first downstream aquatic patch and land corridors are local",()=>{
 const width=6,height=4,elevation=Array.from({length:width*height},(_,i)=>50*(i%width)-10);
 const r=layoutEcologicalTerrain({width,height,elevation,streamThreshold:12});
 for(const e of r.edges){const a=r.cells[Number(e.from.slice(1))],b=r.cells[Number(e.to.slice(1))];if(e.kind==="land")assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),1);if(e.kind==="runoff"){assert.equal(a.aquatic,false);assert.equal(b.aquatic,true);let j=a.receiver;while(j>=0&&!r.cells[j].aquatic)j=r.cells[j].receiver;assert.equal(j,b.index)}}
 assert.ok(r.edges.some(e=>e.kind==="runoff"));
});
test("classification transitions require consecutive evidence and conversion conserves stocks",()=>{
 let pending=null;for(let i=0;i<2;i++){const r=observeBiomeTransition({current:"temperate-forest",target:"temperate-grassland",pending,required:3});assert.equal(r.status,"pending");pending=r.pending}
 assert.equal(observeBiomeTransition({current:"temperate-forest",target:"temperate-grassland",pending,required:3}).status,"ready");
 assert.equal(observeBiomeTransition({current:"temperate-forest",target:"temperate-forest",pending,required:3}).pending,null);
 const patch=initialBiomePatch({id:"a",biome:"temperate-forest"}),r=convertBiomePatch({patch,target:"temperate-grassland"});near(r.materialResidual);assert.equal(r.patch.stock.herbs,0);assert.equal(r.patch.stock.herbivores,patch.stock.herbivores);assert.ok(r.patch.stock.litter>patch.stock.litter);near(stepBiomePatch({patch:r.patch,phase:.5}).metrics.materialResidual);
 const wet=convertBiomePatch({patch:r.patch,target:"freshwater-marsh"});near(wet.materialResidual);near(wet.waterReleased,r.patch.water);assert.equal(wet.patch.stock.fish,0);near(wet.patch.stock.oxygen);
 const dry=convertBiomePatch({patch:initialBiomePatch({id:"b",biome:"temperate-lake"}),target:"tundra"});near(dry.materialResidual);assert.ok(dry.oxygenReleased>0);
});
test("harvest receipts share labor and reserves; clearing, nutrients and irrigation balance",()=>{
 const patch=initialBiomePatch({id:"forest",biome:"temperate-forest"}),r=ecologicalLandUse({patch,hours:4,clearing:.1,nutrientInput:2,irrigation:30,requests:[{id:"second",pool:"mature",quantity:10,reserve:5,hoursPerUnit:2},{id:"first",pool:"mature",quantity:1,reserve:5,hoursPerUnit:2,priority:1,wasteFraction:.2}]});
 near(r.materialResidual);near(r.receipts[0].taken,1);near(r.receipts[1].taken,1);near(r.exported,1.8);near(r.hoursLeft);near(r.patch.water+ r.waterOverflow,patch.water+30);assert.ok(r.cleared>0);assert.equal(patch.stock.mature,95*.28);
 const edges=landUseCorridors({edges:[{from:"a",to:"b",kind:"land",rate:.5},{from:"a",to:"b",kind:"runoff",rate:.5}],pressures:[{id:"a",fragmentation:.8}]});near(edges[0].rate,.1);near(edges[1].rate,.5);
});
test("seeded geography supports repeatable multi-year ecological and extraction accounting",()=>{
 const opts={width:12,height:9,seed:17,weeks:104},a=simulateTerrainEcology(opts),b=simulateTerrainEcology({...opts,develop:true});assert.deepEqual(a,simulateTerrainEcology(opts));assert.ok(Object.keys(a.biomes).length>=3&&a.transfer>0);assert.ok(b.harvested>0&&b.exported>0);
 for(const r of [a,b]){near(r.maximumResidual);near(r.maximumWaterResidual);near(r.maximumOxygenResidual);near(r.initial+r.added-r.exported,r.final)}
});
