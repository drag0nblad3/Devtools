import {test} from "node:test";
import assert from "node:assert/strict";
import {hydraulicStep} from "../lib/hydraulic-terrain.mjs";
import {terrainSupport} from "../lib/terrain-support.mjs";
import {VoxelRegion} from "../lib/voxel-region.mjs";
import {createRegionalTerrainSampler} from "../lib/regional-terrain-sampler.mjs";
import {TerrainInfrastructureImpact} from "../lib/terrain-infrastructure-impact.mjs";
import {partitionRegionRecords} from "../lib/region-records.mjs";
import {encounterFeeding} from "../lib/ecosystem-feeding.mjs";
import {climateAt} from "../lib/ecosystem-climate.mjs";
import {soilWaterStep} from "../lib/ecosystem-soil.mjs";
import {plantCompetition} from "../lib/plant-competition.mjs";
import {decomposeDetritus} from "../lib/ecosystem-decomposition.mjs";
import {disperseStock} from "../lib/ecosystem-dispersal.mjs";
import {diseaseStep} from "../lib/ecosystem-disease.mjs";
import {lifeCycleStep} from "../lib/ecosystem-life-cycle.mjs";
import {pollinationStep} from "../lib/ecosystem-pollination.mjs";
import {disturbBiomass} from "../lib/ecosystem-disturbance.mjs";
import {simulateLivingLandscape,regionalGeologyFixture} from "../examples/living-landscape.mjs";
const near=(x,y=0)=>assert.ok(Math.abs(x-y)<1e-8, x+" != "+y);
test("water and sediment balance under rain, drainage, evaporation and bedrock",()=>{
 let ground=[4,3,2,1,0,0],water=[2,0,0,0,0,0],sediment=[1,0,0,0,0,0],eroded=0,drained=0;
 const bedrock=ground.map(v=>v-.5);
 for(let i=0;i<100;i++){const r=hydraulicStep({width:3,height:2,ground,water,sediment,bedrock,rain:.2,evaporation:.1,outlets:[5]});near(r.waterResidual);near(r.solidResidual);assert.ok(r.water.every(v=>v>=0));assert.ok(r.sediment.every(v=>v>=0));assert.ok(r.ground.every((v,i)=>v>=bedrock[i]-1e-8));({ground,water,sediment}=r);eroded+=r.eroded;drained+=r.drainedWater}
 assert.ok(eroded>0&&drained>0);
});
test("excavation removes anchored support path and proposes collapse",()=>{
 const cells=[{x:0,y:0,z:0,mass:1,strength:10,anchor:true},{x:0,y:1,z:0,mass:1,strength:10,anchor:false},{x:0,y:2,z:0,mass:1,strength:10,anchor:false}];
 assert.equal(terrainSupport({cells}).destroyed.length,0);
 assert.equal(terrainSupport({cells,removed:["0:1:0"]}).destroyed.length,2);
});
test("voxel excavation across seam invalidates both chunks and restores edits",()=>{
 const opts={sample:(x,y,z)=>y<0?1:0,baseId:"rock-v1",chunkSize:2},v=new VoxelRegion(opts);
 const r=v.commit({expected:0,patch:[{cell:[0,-1,0],from:1,to:0}]});
 assert.equal(r.status,"committed");assert.ok(r.chunks.some(c=>c[0]===-1));assert.ok(r.chunks.some(c=>c[0]===0));
 const restored=new VoxelRegion(opts).restore(JSON.parse(JSON.stringify(v.checkpoint())));assert.equal(restored.material(0,-1,0),0);assert.deepEqual(restored.mesh([0,-1,0]),v.mesh([0,-1,0]));
});
test("regional sampling is continuous and repeatable; infrastructure queries only affected cells",()=>{
 const s=createRegionalTerrainSampler({width:2,height:2,elevation:[0,10,20,30],spacing:10});near(s(5,5),15);
 const a=regionalGeologyFixture(),b=regionalGeologyFixture();near(a.sample(64,92),b.sample(64,92));
 const index=new TerrainInfrastructureImpact();index.register("road",[[0,0],[1,0]]);index.register("house",[[1,0]]);index.register("pipe",[[3,2]]);
 assert.deepEqual(index.affected([{x:1,y:0,from:2,to:3}]),["house","road"]);index.remove("road");assert.deepEqual(index.affected([{x:1,y:0,from:2,to:3}]),["house"]);
});
test("signed region partition is canonical and budget atomic",()=>{
 const rows=[[-1,0,5],[0,0,7],[-16,1,3],[16,0,9]];
 const r=partitionRegionRecords({records:rows,regionSize:16});assert.equal(r.regions.length,3);assert.equal(r.regions[0].records.length,2);
 assert.equal(partitionRegionRecords({records:rows,regionSize:16,maxRegions:1}).status,"budget");
});
test("climate seasons and soil demand preserve water",()=>{
 assert.ok(climateAt({day:180,latitude:45,elevation:0}).temperature>climateAt({day:0,latitude:45,elevation:0}).temperature);
 const r=soilWaterStep({water:3,capacity:4,rain:8,evaporation:1,demands:[3,6]});near(r.residual);near(r.uptake[1],2*r.uptake[0]);near(r.water);
});
test("plant growth shares nutrients, germinates from stock and recycles deaths",()=>{
 const plants=[{id:"a",biomass:5,seeds:2,growth:.5,germination:.5,mortality:.1,waterPerUnit:1,minTemp:0,maxTemp:40},{id:"b",biomass:5,seeds:0,growth:.5,mortality:.1,waterPerUnit:1,minTemp:0,maxTemp:40}];
 const r=plantCompetition({plants,nutrients:1,water:2,space:20,temperature:20});near(r.grown,1);near(r.plants.reduce((s,p)=>s+p.biomass+p.seeds,0)+r.nutrients+r.litter,13);
 const d=decomposeDetritus({detritus:4,nutrients:2,temperature:20,moisture:1,rate:.5,leachFraction:.1});near(d.residual);assert.ok(d.converted>0);
});
test("dispersal shares destination capacity and conserves stock",()=>{
 const r=disperseStock({sites:[{stock:8,capacity:8},{stock:4,capacity:4},{stock:0,capacity:3}],links:[{from:0,to:2,request:8},{from:1,to:2,request:4}]});near(r.residual);near(r.stock[2],3);near(r.transfers[0].amount,2);
});
test("disease cannot appear without exposure, deaths accounted",()=>{
 const a=diseaseStep({susceptible:100,infected:0,recovered:0,transmission:.5,recovery:.1,mortality:.05});near(a.newInfections);
 const b=diseaseStep({susceptible:90,infected:10,recovered:0,transmission:.5,recovery:.1,mortality:.05});near(b.residual);assert.ok(b.newInfections>0&&b.deaths>0);
});
test("food-limited life cycle and pollination cannot create free reproduction",()=>{
 const stages=[{id:"young",count:0,capacity:10},{id:"adult",count:4,capacity:10}];
 const r=lifeCycleStep({stages,transitions:[],breeders:["adult"],birthStage:"young",food:3,foodPerBirth:2,fecundity:2},{next:()=>.5});
 assert.equal(r.births,1);assert.equal(r.foodRemaining,1);
 const p=pollinationStep({plants:[{biomass:4,seedLimit:3,visitsRequired:2}],visitors:[2],links:[{visitor:0,plant:0,request:9}]});near(p.plants[0].seeds,1);near(p.plants[0].biomass,3);
 const f=disturbBiomass({biomass:[3,7],damage:[1,.5],ashFraction:.2,exportFraction:.1});near(f.killed,f.ash+f.exported+f.detritus);
});
test("living landscapes replay deterministically and conserve nutrient, water and solid balances",()=>{
 const a=simulateLivingLandscape({days:180,width:6,height:4}),b=simulateLivingLandscape({days:180,width:6,height:4});
 assert.deepEqual(a,b);assert.ok(a.growth>0&&a.consumed>0&&a.moved>0&&a.fires>0);assert.ok(a.maxMassResidual<1e-7&&a.maxWaterResidual<1e-7&&a.maxSolidResidual<1e-7);
 const dry=simulateLivingLandscape({days:180,width:6,height:4,drought:true});assert.ok(dry.final.soilWater<a.final.soilWater);
});

test("feeding demand declines with prey density, without rescue stock",()=>{
 const f=prey=>encounterFeeding({consumer:4,prey,maxIntake:.3,halfSaturation:2});
 near(f(0));near(f(2),.6);assert.ok(f(.1)<f(2));assert.ok(f(100)<1.2);
});
