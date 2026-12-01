import {ecologicalBiome} from "./ecosystem-biomes.mjs";
import {biomeStockTotal} from "./ecosystem-biome-step.mjs";
// Apply labor-limited harvest to the ecology's actual existing stock. Do not
// use a second independent renewable regeneration stock for the same biomass.
// Requests are proposals; returned harvest receipts are the only supply.
const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e12,ratio=v=>qty(v)&&v<=1,tag=v=>typeof v==="string"&&v.length>0&&v.length<=160;
export function ecologicalLandUse({patch,requests=[],hours=0,clearing=0,nutrientInput=0,irrigation=0,waterCapacity=null}){
 if(!patch||!tag(patch.id)||!patch.stock||!Object.values(patch.stock).every(qty)||!qty(patch.water)||!Array.isArray(requests)||requests.length>100000||!qty(hours)||!ratio(clearing)||!qty(nutrientInput)||!qty(irrigation))throw Error("invalid land use");
 const p=ecologicalBiome(patch.biome),aquatic=p.kind==="aquatic",expected=aquatic?["nutrients","algae","plants","invertebrates","fish","predators","detritus","oxygen"]:p.kind==="forest"?["seeds","young","saplings","mature","litter","nutrients","herbivores","predators"]:["herbs","shrubs","herbSeeds","shrubSeeds","litter","nutrients","herbivores","predators"];
 if(Object.keys(patch.stock).length!==expected.length||!expected.every(k=>Object.hasOwn(patch.stock,k)))throw Error("invalid land use stock schema");
 const living=aquatic?["algae","plants","invertebrates","fish","predators"]:p.kind==="forest"?["young","saplings","mature","herbivores","predators"]:["herbs","shrubs","herbivores","predators"];
 const s={...patch.stock},before=biomeStockTotal(s),ids=new Set(),receipts=[];
 for(const q of requests){if(!q||!tag(q.id)||ids.has(q.id)||!living.includes(q.pool)||!qty(q.quantity)||!qty(q.reserve??0)||!qty(q.hoursPerUnit)||q.hoursPerUnit<=0||!Number.isFinite(q.priority??0)||!ratio(q.wasteFraction??0))throw Error("invalid harvest proposal");ids.add(q.id)}
 let left=hours,exported=0,cleared=0;
 const dead=aquatic?"detritus":"litter";
 // Clearing is separate from extraction. Removed vegetation stays on site.
 for(const k of living.filter(k=>!["herbivores","predators","invertebrates","fish"].includes(k))){const v=s[k]*clearing;s[k]-=v;s[dead]+=v;cleared+=v}
 for(const q of [...requests].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:a.id>b.id?1:0))){
  const taken=Math.min(q.quantity,Math.max(0,s[q.pool]-(q.reserve??0)),left/q.hoursPerUnit),waste=taken*(q.wasteFraction??0),used=taken*q.hoursPerUnit;
  s[q.pool]-=taken;s[dead]+=waste;left=Math.max(0,left-used);exported+=taken-waste;
  receipts.push({id:q.id,pool:q.pool,taken,exported:taken-waste,waste,unmet:q.quantity-taken,hours:used});
 }
 s.nutrients+=nutrientInput;
 if(Object.values(s).some(v=>!qty(v)))throw Error("land use stock overflow");
 const cap=aquatic?0:waterCapacity??p.waterCapacity;
 if(!qty(cap)||patch.water>cap)throw Error("invalid land use water capacity");
 const water=Math.min(cap,patch.water+irrigation);
 return {patch:{...patch,stock:s,water},receipts,exported,cleared,nutrientInput,hoursLeft:left,waterInput:irrigation,waterOverflow:patch.water+irrigation-water,materialResidual:before+nutrientInput-biomeStockTotal(s)-exported};
}
// Persistent land-use pressure can reduce habitat connectivity without
// changing terrain or introducing global animal knowledge. Nutrient transport
// along runoff corridors is not reduced by fences or roads.
export function landUseCorridors({edges,pressures}){
 if(!Array.isArray(edges)||edges.length>1000000||!Array.isArray(pressures)||pressures.length>100000)throw Error("invalid land use corridors");
 const by=new Map();for(const p of pressures){if(!p||!tag(p.id)||by.has(p.id)||!ratio(p.fragmentation))throw Error("invalid habitat pressure");by.set(p.id,p.fragmentation)}
 return edges.map(e=>{if(!e||!tag(e.from)||!tag(e.to)||!["land","water","shore","runoff"].includes(e.kind)||!ratio(e.rate))throw Error("invalid corridor");const factor=(e.kind==="runoff"||e.kind==="water")?1:(1-(by.get(e.from)??0))*(1-(by.get(e.to)??0));return {...e,rate:e.rate*factor}})
}
