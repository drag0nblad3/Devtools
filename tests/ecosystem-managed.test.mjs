import {test} from "node:test";
import assert from "node:assert/strict";
import {farmStep} from "../lib/ecosystem-agriculture.mjs";
import {establishFarm,abandonFarm} from "../lib/ecosystem-farm-conversion.mjs";
import {floodExposure,soilConditionStep} from "../lib/ecosystem-flood-exposure.mjs";
import {initialBiomePatch,biomeStockTotal} from "../lib/ecosystem-biome-step.mjs";
import {simulateManagedEcology} from "../examples/managed-ecology.mjs";
const near=(a,b=0)=>assert.ok(Math.abs(a-b)<1e-7,a+" != "+b);
test("flood levels respect barriers, connectivity, and salt source",()=>{
 const r=floodExposure({width:5,height:1,elevation:[0,1,4,1,0],waterSources:[{cell:0,level:3,salinity:30},{cell:4,level:2,salinity:0}]});
 assert.equal(r.visited,4);near(r.cells[1].depth,2);near(r.cells[1].salinity,30);near(r.cells[2].depth);near(r.cells[3].depth,1);near(r.cells[3].salinity);
 assert.equal(floodExposure({width:5,height:1,elevation:[0,1,4,1,0],waterSources:[],maxCells:2}).status,"budget");
});
test("soil condition deteriorates under persistent pressure and recovers with cover",()=>{
 let c=1;for(let i=0;i<52;i++)c=soilConditionStep({condition:c,erosion:1,compaction:.7,salt:.2}).condition;assert.ok(c<.1);
 let recovered=c;for(let i=0;i<52;i++)recovered=soilConditionStep({condition:recovered,cover:1,restoration:.5}).condition;assert.ok(recovered>.9);
});
test("farm establishment and abandonment conserve material without spawning crop or livestock",()=>{
 const wild=initialBiomePatch({id:"field",biome:"temperate-grassland"}),f=establishFarm({patch:wild});near(f.residual);near(f.farm.stock.crop);near(f.farm.stock.livestock);near(f.farm.stock.pasture,wild.stock.herbs);
 const a=abandonFarm({farm:f.farm});near(a.residual);near(a.patch.stock.herbs,wild.stock.herbs);near(biomeStockTotal(a.patch.stock),biomeStockTotal(wild.stock));near(a.patch.stock.herbivores);
});
test("farm inputs and labor have explicit receipts; no crop, seed or livestock rescue",()=>{
 const f=establishFarm({patch:initialBiomePatch({id:"field",biome:"temperate-grassland"})}).farm;
 const r=farmStep({stock:f.stock,water:f.water,inputs:{seed:4,livestock:3,feed:2},labor:4,sow:2,harvest:5,slaughter:2});near(r.materialResidual);near(r.waterResidual);near(r.planted,2);assert.ok(r.consumed>0);assert.ok(r.harvest.crop+r.harvest.livestock<=2+1e-9);near(r.imported,9);
 const empty=farmStep({stock:f.stock,water:f.water,labor:99,sow:10,harvest:10,slaughter:10});near(empty.stock.crop);near(empty.stock.livestock);near(empty.exported);
 const abandoned=farmStep({stock:r.stock,water:r.water,labor:99,sow:10,harvest:10,slaughter:10,abandoned:true});near(abandoned.planted);near(abandoned.exported);near(abandoned.materialResidual);
});
test("managed floodplain conserves inputs and exports over abandonment and recovery",()=>{
 const a=simulateManagedEcology(),b=simulateManagedEcology({restore:true}),c=simulateManagedEcology({flooding:false});
 assert.deepEqual(a,simulateManagedEcology());assert.ok(a.harvest>0&&a.animalHarvest>0&&a.abandonment&&a.wild&&!a.farm);assert.ok(a.floodWeeks>0&&b.condition>a.condition&&c.floodWeeks===0);
 for(const r of [a,b,c]){near(r.maximumResidual);near(r.maximumWaterResidual);near(r.maximumOxygenResidual);near(r.initial+r.imported-r.exported,r.final)}
});
