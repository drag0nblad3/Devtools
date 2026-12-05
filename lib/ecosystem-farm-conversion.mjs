import {initialBiomePatch,biomeStockTotal} from "./ecosystem-biome-step.mjs";
import {ecologicalBiome} from "./ecosystem-biomes.mjs";
// Explicit replacement of a wild patch by managed land, or vice versa.
// Never run both on the same footprint; caller owns graph and save revision.
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>qty(v)&&v<=1;
const keys=["crop","seed","pasture","pastureSeed","livestock","feed","litter","nutrients"];
const total=s=>Object.values(s).reduce((a,v)=>a+v,0);
export function establishFarm({patch,capacity=25,retainPasture=1}){
 if(!patch||!qty(patch.water)||!patch.stock||!Object.values(patch.stock).every(qty)||!qty(capacity)||!ratio(retainPasture))throw Error("invalid farm conversion");
 const p=ecologicalBiome(patch.biome);if(p.kind==="aquatic")throw Error("aquatic farm conversion unsupported");
 const expected=initialBiomePatch({id:patch.id,biome:patch.biome,scale:0}).stock;
 if(Object.keys(expected).length!==Object.keys(patch.stock).length||!Object.keys(expected).every(k=>Object.hasOwn(patch.stock,k)))throw Error("invalid wild stocks");
 const s=Object.fromEntries(keys.map(k=>[k,0])),old=patch.stock;
 s.nutrients=old.nutrients;s.litter=old.litter;
 // Herbaceous biomass can remain as pasture; crops/livestock need imports.
 if(p.kind==="open"){s.pasture=old.herbs*retainPasture;s.pastureSeed=old.herbSeeds*retainPasture}
 const before=biomeStockTotal(old),dead=before-total(s);s.litter+=dead;
 const water=Math.min(capacity,patch.water);
 return {farm:{id:patch.id,formerBiome:patch.biome,stock:s,water},converted:dead,waterReleased:patch.water-water,residual:before-total(s)};
}
export function abandonFarm({farm,target=farm?.formerBiome,feralFraction=0,retainPasture=1}){
 if(!farm||!qty(farm.water)||!farm.stock||Object.keys(farm.stock).length!==keys.length||!keys.every(k=>qty(farm.stock[k]))||!ratio(feralFraction)||!ratio(retainPasture))throw Error("invalid farm abandonment");
 const p=ecologicalBiome(target);if(p.kind==="aquatic")throw Error("aquatic recovery unsupported");
 const s=initialBiomePatch({id:farm.id,biome:target,scale:0}).stock,old=farm.stock;
 s.nutrients=old.nutrients;s.litter=old.litter;s.herbivores=old.livestock*feralFraction;
 if(p.kind==="open"){s.herbs=old.pasture*retainPasture;s.herbSeeds=old.pastureSeed*retainPasture}
 const before=total(old),dead=before-biomeStockTotal(s);s.litter+=dead;
 const water=Math.min(p.waterCapacity,farm.water);
 return {patch:{id:farm.id,biome:target,stock:s,water},converted:dead,waterReleased:farm.water-water,residual:before-biomeStockTotal(s)};
}
