import {ecologicalBiome,biomeSeason} from "./ecosystem-biomes.mjs";
import {aquaticHabitatStep} from "./ecosystem-aquatic.mjs";
import {forestPatchStep} from "./ecosystem-forest.mjs";
import {openHabitatStep} from "./ecosystem-open-habitat.mjs";
import {habitatFeedback} from "./ecosystem-habitat-feedback.mjs";
import {soilWaterStep} from "./ecosystem-soil.mjs";
import {dietStep} from "./ecosystem-diet.mjs";
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
export function biomeStockTotal(stock){return Object.entries(stock).reduce((n,[k,v])=>n+(k==="oxygen"?0:v),0)}
// Explicit initial condition only. Never called from step or recovery.
// Caller can replace any stock and retain its own validated checkpoint.
export function initialBiomePatch({id,biome,scale=1}){
 if(typeof id!=="string"||!id||!qty(scale)||scale>100)throw Error("invalid initial patch");
 const p=ecologicalBiome(biome);
 const stock=p.kind==="aquatic"?{nutrients:8,algae:2,plants:4,invertebrates:3,fish:4,predators:1,detritus:4,oxygen:p.oxygenCapacity*.8}:p.kind==="forest"?{seeds:4,young:4,saplings:5,mature:p.space*.28,litter:6,nutrients:35,herbivores:3,predators:1}:{herbs:p.space*.22,shrubs:p.space*.1,herbSeeds:3,shrubSeeds:2,litter:6,nutrients:30,herbivores:3,predators:1};
 for(const k of Object.keys(stock))if(k!=="oxygen")stock[k]*=scale;
 return {id,biome,stock,water:p.kind==="aquatic"?0:p.waterCapacity*.5};
}
export function stepBiomePatch({patch,profile=null,phase,forcing={},disturbance=0}){
 if(!patch||typeof patch.id!=="string"||!patch.id||!patch.stock||!Object.values(patch.stock).every(qty)||!qty(patch.water)||!qty(disturbance)||disturbance>1)throw Error("invalid biome patch");
 const base=ecologicalBiome(patch.biome),p=profile??base;if(p.kind!==base.kind)throw Error("profile kind mismatch");const c=biomeSeason({...forcing,profile:p,phase}),before=biomeStockTotal(patch.stock);
 const expected=p.kind==="aquatic"?["nutrients","algae","plants","invertebrates","fish","predators","detritus","oxygen"]:p.kind==="forest"?["seeds","young","saplings","mature","litter","nutrients","herbivores","predators"]:["herbs","shrubs","herbSeeds","shrubSeeds","litter","nutrients","herbivores","predators"];
 if(Object.keys(patch.stock).length!==expected.length||!expected.every(k=>Object.hasOwn(patch.stock,k)))throw Error("unexpected patch stock schema");
 if(p.kind==="aquatic"){
  const r=aquaticHabitatStep({...p.vegetation,stock:patch.stock,depth:c.depth,temperature:c.temperature,light:c.light,oxygenCapacity:c.oxygenCapacity,reaeration:p.reaeration,producerCapacity:p.producerCapacity,thermalRange:p.thermalRange,salinityStress:c.salinityStress,iceCover:c.iceCover});
  // Disturbance is an explicit loss to local detritus, no hidden export.
  let killed=0;for(const k of ["algae","plants","invertebrates","fish","predators"]){const loss=r.stock[k]*disturbance;r.stock[k]-=loss;r.stock.detritus+=loss;killed+=loss}
  return {patch:{...patch,stock:r.stock},conditions:c,metrics:{growth:r.growth,killed:r.deaths+killed,oxygenStress:r.stress,oxygenResidual:r.oxygen.residual,materialResidual:before-biomeStockTotal(r.stock)}};
 }
 const s=patch.stock,plantMass=p.kind==="forest"?s.young+s.saplings+s.mature:s.herbs+s.shrubs,feedback=habitatFeedback({leafArea:plantMass/Math.max(1,p.space*.3),rootMass:plantMass/Math.max(1,p.space*.4),litter:s.litter/20,waterDepth:0});
 if(!qty(s.herbivores)||!qty(s.predators)||!qty(p.waterCapacity)||patch.water>p.waterCapacity)throw Error("invalid terrestrial patch");
 const soil=soilWaterStep({water:patch.water,capacity:p.waterCapacity,rain:c.rain,infiltration:.9*feedback.infiltrationMultiplier,evaporation:Math.max(.15,1+c.temperature*.02)*feedback.evaporationMultiplier,drainage:.15});
 const update=p.kind==="forest"?forestPatchStep:openHabitatStep,r=update({...p.vegetation,stock:s,water:soil.water,light:c.light,temperature:c.temperature,dormancy:c.dormancy,space:p.space,disturbance});
 const next={...r.stock,herbivores:s.herbivores,predators:s.predators},prey=p.kind==="forest"?"young":"herbs",alternate=p.kind==="forest"?"saplings":"shrubs";
 const food=dietStep({biomass:[next[prey],next[alternate],next.herbivores,next.predators],consumers:[{id:2,maxIntake:.15,halfSaturation:1},{id:3,maxIntake:.09,halfSaturation:1}],links:[{prey:0,predator:2,efficiency:.45},{prey:1,predator:2,preference:.25,efficiency:.3},{prey:2,predator:3,access:1-.5*feedback.refuge,efficiency:.5}]});
 [next[prey],next[alternate],next.herbivores,next.predators]=food.biomass;next.litter+=food.waste;
 for(const k of ["herbivores","predators"]){const death=next[k]*(.012+.01*c.dormancy);next[k]-=death;next.litter+=death}
 return {patch:{...patch,stock:next,water:r.water},conditions:c,metrics:{growth:r.growth,killed:r.killed,cover:r.cover,runoff:soil.runoff+soil.drained,waterResidual:patch.water+c.rain-r.water-soil.runoff-soil.drained-soil.evaporated-r.waterUsed,materialResidual:before-biomeStockTotal(next)}};
}
