import {listEcologicalBiomes,ecologicalBiome} from "../lib/ecosystem-biomes.mjs";
import {initialBiomePatch,stepBiomePatch,biomeStockTotal} from "../lib/ecosystem-biome-step.mjs";
import {exchangeBiomeNetwork} from "../lib/ecosystem-biome-network.mjs";
// A synthetic connected biome mosaic, not a geographic climate model.
// One update per habitat per reference week; no individual agent allocation.
export function simulateBiomeMosaic({weeks=260,drought=false,saltIntrusion=false,disturbance=false}={}){
 if(!Number.isSafeInteger(weeks)||weeks<1||weeks>10000||![drought,saltIntrusion,disturbance].every(v=>typeof v==="boolean"))throw Error("invalid biome mosaic");
 let patches=listEcologicalBiomes().map(biome=>initialBiomePatch({id:biome,biome}));
 const profiles=new Map(patches.map(p=>[p.id,ecologicalBiome(p.biome)]));
 const edges=[],connect=(from,to,kind,rate)=>edges.push({from,to,kind,rate}),pair=(a,b,kind,rate)=>{connect(a,b,kind,rate);connect(b,a,kind,rate)};
 for(const [a,b] of [["tropical-forest","savanna"],["savanna","dry-woodland"],["dry-woodland","hot-desert"],["temperate-forest","temperate-grassland"],["temperate-grassland","mediterranean-scrub"],["temperate-forest","boreal-forest"],["boreal-forest","tundra"],["tundra","alpine-meadow"]])pair(a,b,"land",.08);
 for(const [a,b] of [["tropical-forest","freshwater-marsh"],["temperate-forest","freshwater-stream"],["boreal-forest","peat-wetland"],["savanna","seasonal-pond"],["temperate-grassland","temperate-lake"],["mediterranean-scrub","estuary"],["alpine-meadow","freshwater-stream"]]){connect(a,b,"runoff",.035);connect(b,a,"shore",.025)}
 for(const [a,b,r] of [["freshwater-stream","temperate-lake",.07],["temperate-lake","estuary",.025],["freshwater-marsh","estuary",.04],["peat-wetland","freshwater-stream",.025],["estuary","salt-marsh",.035],["salt-marsh","estuary",.02],["estuary","coastal-sea",.04],["coastal-sea","open-ocean",.025]])connect(a,b,"water",r);
 const total=()=>patches.reduce((s,p)=>s+biomeStockTotal(p.stock),0),initial=total(),history=[];
 let maximumResidual=0,maximumWaterResidual=0,maximumOxygenResidual=0,transferred=0,patchUpdates=0,iceWeeks=0,dryWeeks=0,aquaticStressWeeks=0,killed=0;
 for(let w=0;w<weeks;w++){
  const updates=patches.map(p=>{
   const dry=drought&&["savanna","dry-woodland","hot-desert","mediterranean-scrub","seasonal-pond","freshwater-marsh"].includes(p.id)? .85:0;
   const salinityOffset=saltIntrusion&&["estuary","salt-marsh","freshwater-marsh"].includes(p.id)&&w%52>20&&w%52<36?12:0;
   const damage=disturbance&&w===52&&["temperate-forest","savanna","mediterranean-scrub"].includes(p.id)?.7:0;
   return stepBiomePatch({patch:p,profile:profiles.get(p.id),phase:(w%52)/52,forcing:{drought:dry,salinityOffset},disturbance:damage});
  });
  for(const u of updates){const m=u.metrics,c=u.conditions;patchUpdates++;maximumResidual=Math.max(maximumResidual,Math.abs(m.materialResidual));maximumWaterResidual=Math.max(maximumWaterResidual,Math.abs(m.waterResidual??0));maximumOxygenResidual=Math.max(maximumOxygenResidual,Math.abs(m.oxygenResidual??0));iceWeeks+=Number((c.iceCover??0)>0);dryWeeks+=Number(c.depth===0);aquaticStressWeeks+=Number((m.oxygenStress??0)>.5);killed+=m.killed}
  const ex=exchangeBiomeNetwork({updates,edges});patches=ex.patches;transferred+=ex.transfers.reduce((s,t)=>s+t.amount,0);maximumResidual=Math.max(maximumResidual,Math.abs(initial-total()),Math.abs(ex.residual));
  if(w%52===51||w===weeks-1)history.push({week:w+1,cover:Object.fromEntries(updates.filter(u=>u.metrics.cover!==undefined).map(u=>[u.patch.id,u.metrics.cover])),oxygen:Object.fromEntries(patches.filter(p=>Object.hasOwn(p.stock,"oxygen")).map(p=>[p.id,p.stock.oxygen]))});
 }
 return {weeks,habitats:patches.length,corridors:edges.length,patchUpdates,initial,finalTotal:total(),maximumResidual,maximumWaterResidual,maximumOxygenResidual,transferred,iceWeeks,dryWeeks,aquaticStressWeeks,killed,history,patches};
}
