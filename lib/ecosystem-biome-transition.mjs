import {ecologicalBiome} from "./ecosystem-biomes.mjs";
import {initialBiomePatch,biomeStockTotal} from "./ecosystem-biome-step.mjs";
// Hysteretic habitat classification. A changing target must persist across
// caller-selected observation intervals; a single drought doesn't relabel land.
export function observeBiomeTransition({current,target,pending=null,required=12}){
 ecologicalBiome(current);ecologicalBiome(target);
 if(!Number.isSafeInteger(required)||required<1||required>1000000||pending!==null&&(!pending||typeof pending.target!=="string"||!Number.isSafeInteger(pending.observations)||pending.observations<1||pending.observations>=required))throw Error("invalid biome transition observation");
 if(pending)ecologicalBiome(pending.target);
 if(current===target)return {status:"stable",pending:null};
 const observations=pending?.target===target?pending.observations+1:1;
 return observations>=required?{status:"ready",target,pending:null}:{status:"pending",pending:{target,observations}};
}
// A land-use or climate-driven habitat change does not re-initialize biology.
// Similar guild schemas retain existing stocks. Incompatible living stock
// becomes detritus/litter, rather than spontaneously becoming new species.
// Separate water and oxygen boundary receipts are explicit.
export function convertBiomePatch({patch,target,waterCapacity=null,retainCompatible=true}){
 if(!patch||typeof patch.id!=="string"||!patch.id||!patch.stock||!Object.values(patch.stock).every(v=>Number.isFinite(v)&&v>=0&&v<=1e12)||!Number.isFinite(patch.water)||patch.water<0||typeof retainCompatible!=="boolean")throw Error("invalid biome conversion");
 const old=ecologicalBiome(patch.biome),next=ecologicalBiome(target),template=initialBiomePatch({id:patch.id,biome:target,scale:0}).stock;
 const originalKeys=Object.keys(initialBiomePatch({id:patch.id,biome:patch.biome,scale:0}).stock);
 if(originalKeys.length!==Object.keys(patch.stock).length||!originalKeys.every(k=>Object.hasOwn(patch.stock,k)))throw Error("invalid source stock schema");
 const before=biomeStockTotal(patch.stock),s=Object.fromEntries(Object.keys(template).map(k=>[k,0])),deadPool=next.kind==="aquatic"?"detritus":"litter";
 let converted=0;
 for(const [k,v] of Object.entries(patch.stock)){
  if(k==="oxygen")continue;
  if(k==="nutrients"||k==="litter"||k==="detritus"){s[k==="nutrients"?k:deadPool]+=v;continue}
  const compatible=retainCompatible&&Object.hasOwn(s,k)&&(old.kind===next.kind||old.kind!=="aquatic"&&next.kind!=="aquatic"&&["herbivores","predators"].includes(k));
  if(compatible)s[k]+=v;else{s[deadPool]+=v;converted+=v}
 }
 const cap=next.kind==="aquatic"?0:waterCapacity??next.waterCapacity;
 if(!Number.isFinite(cap)||cap<0||cap>1e12)throw Error("invalid water capacity");
 const water=Math.min(patch.water,cap),oxygen=next.kind==="aquatic"&&old.kind==="aquatic"?Math.min(patch.stock.oxygen,next.oxygenCapacity):0;
 if(Object.hasOwn(s,"oxygen"))s.oxygen=oxygen;
 return {patch:{...patch,biome:target,stock:s,water},converted,waterReleased:patch.water-water,oxygenReleased:(patch.stock.oxygen??0)-oxygen,materialResidual:before-biomeStockTotal(s)};
}
