import {test} from "node:test";
import assert from "node:assert/strict";
import {listEcologicalBiomes,ecologicalBiome,biomeSeason,chooseLandBiome} from "../lib/ecosystem-biomes.mjs";
import {initialBiomePatch,stepBiomePatch,biomeStockTotal} from "../lib/ecosystem-biome-step.mjs";
import {exchangeBiomeNetwork} from "../lib/ecosystem-biome-network.mjs";
import {simulateBiomeMosaic} from "../examples/biome-mosaic.mjs";
const near=(a,b=0)=>assert.ok(Math.abs(a-b)<1e-7,a+" != "+b);
test("nineteen detached editable biome presets and transparent coarse selection",()=>{
 assert.equal(listEcologicalBiomes().length,19);const p=ecologicalBiome("tundra");p.vegetation.herbGrowth=99;assert.ok(ecologicalBiome("tundra").vegetation.herbGrowth<1);
 assert.equal(chooseLandBiome({temperature:27,rain:10}),"tropical-forest");assert.equal(chooseLandBiome({temperature:-7,rain:3}),"tundra");assert.equal(chooseLandBiome({temperature:7,rain:3,elevation:2800}),"alpine-meadow");assert.equal(chooseLandBiome({temperature:26,rain:.4}),"hot-desert");
});
test("seasonal profiles distinguish winter ice, wetland drying and salinity stress",()=>{
 const lake=ecologicalBiome("temperate-lake"),stream=ecologicalBiome("freshwater-stream"),pond=ecologicalBiome("seasonal-pond");
 const cold=biomeSeason({profile:lake,phase:0,temperatureOffset:-5}),summer=biomeSeason({profile:lake,phase:.5});
 assert.ok(cold.iceCover>0&&summer.iceCover===0);assert.ok(biomeSeason({profile:stream,phase:.5,salinityOffset:12}).salinityStress>0);assert.equal(biomeSeason({profile:pond,phase:.5,drought:1}).depth,0);
});
test("every biome can update independently and preserves material and water or oxygen accounts",()=>{
 for(const biome of listEcologicalBiomes()){
  const patch=initialBiomePatch({id:biome,biome}),before=biomeStockTotal(patch.stock);
  for(const phase of [0,.25,.5,.75]){
   const r=stepBiomePatch({patch,phase});near(r.metrics.materialResidual);near(r.metrics.waterResidual??0);near(r.metrics.oxygenResidual??0);near(biomeStockTotal(r.patch.stock),before);assert.ok(Object.values(r.patch.stock).every(v=>Number.isFinite(v)&&v>=0));
  }
 }
});
test("empty living stocks do not respawn in any biome",()=>{
 for(const biome of listEcologicalBiomes()){const patch=initialBiomePatch({id:biome,biome});for(const k of Object.keys(patch.stock))if(!["nutrients","oxygen","litter","detritus"].includes(k))patch.stock[k]=0;const r=stepBiomePatch({patch,phase:.5});for(const k of Object.keys(r.patch.stock))if(!["nutrients","oxygen","litter","detritus"].includes(k))near(r.patch.stock[k])}
});
test("freshwater to ocean transports nutrients but does not freely move incompatible animals",()=>{
 const a=stepBiomePatch({patch:initialBiomePatch({id:"a",biome:"freshwater-stream"}),phase:.5}),b=stepBiomePatch({patch:initialBiomePatch({id:"b",biome:"open-ocean"}),phase:.5});
 const r=exchangeBiomeNetwork({updates:[a,b],edges:[{from:"a",to:"b",kind:"water",rate:.3}]});near(r.residual);assert.ok(r.transfers.find(t=>t.source==="nutrients").amount>0);near(r.transfers.find(t=>t.source==="fish").amount);
 const dry={...b,conditions:{...b.conditions,depth:0}},d=exchangeBiomeNetwork({updates:[a,dry],edges:[{from:"a",to:"b",kind:"water",rate:.3}]});assert.equal(d.transfers.length,0);
});
test("five-year mosaic is deterministic and stress changes ecosystem behavior without leaking stocks",()=>{
 const a=simulateBiomeMosaic(),b=simulateBiomeMosaic({drought:true,saltIntrusion:true,disturbance:true});
 assert.deepEqual(a,simulateBiomeMosaic());assert.equal(a.patchUpdates,19*260);assert.ok(a.transferred>0&&b.dryWeeks>a.dryWeeks&&b.aquaticStressWeeks>a.aquaticStressWeeks);assert.ok(b.history.at(-1).cover.savanna<a.history.at(-1).cover.savanna);for(const r of [a,b]){near(r.maximumResidual);near(r.maximumWaterResidual);near(r.maximumOxygenResidual)}
});
