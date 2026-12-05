import {soilWaterStep} from "./ecosystem-soil.mjs";
// Layered soil bucket cascade. Water moves downward with dissolved nutrient;
// plants compete for each layer using root-specific demand. Opening nutrient
// concentration controls leaching, never more than the available mineral stock.
export function soilProfileStep({layers,rain=0,evaporation=0,roots=[]}){
 const ok=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(!Array.isArray(layers)||!layers.length||layers.length>64||!Array.isArray(roots)||roots.length>4096||![rain,evaporation].every(ok))throw Error("invalid soil profile");
 for(const l of layers)if(!l||![l.water,l.capacity,l.nutrients,l.drainage].every(ok)||l.water>l.capacity||!Number.isFinite(l.infiltration??1)||(l.infiltration??1)<0||(l.infiltration??1)>1)throw Error("invalid soil layer");
 for(const r of roots)if(!Array.isArray(r)||r.length!==layers.length||!r.every(ok))throw Error("invalid root demand");
 let inflow=rain,solute=0,runoff=0,runoffNutrients=0,evaporated=0;const uptake=roots.map(()=>0),next=[];
 for(let i=0;i<layers.length;i++){
  const l=layers[i],result=soilWaterStep({water:l.water,capacity:l.capacity,rain:inflow,infiltration:l.infiltration??1,evaporation:i===0?evaporation:0,drainage:l.drainage,demands:roots.map(r=>r[i])});
  const admitted=inflow-result.runoff,admittedSolute=inflow?solute*admitted/inflow:0;
  runoff+=result.runoff;runoffNutrients+=solute-admittedSolute;evaporated+=result.evaporated;
  const stock=l.nutrients+admittedSolute,mixed=l.water+admitted,leached=mixed?stock*Math.min(1,result.drained/mixed):0;
  next.push({...l,water:result.water,nutrients:stock-leached});
  for(let j=0;j<roots.length;j++)uptake[j]+=result.uptake[j];
  inflow=result.drained;solute=leached;
 }
 const sum=(a,k)=>a.reduce((s,l)=>s+l[k],0);
 return {layers:next,uptake,runoff,runoffNutrients,drained:inflow,leached:solute,evaporated,waterResidual:sum(layers,"water")+rain-sum(next,"water")-runoff-inflow-evaporated-uptake.reduce((a,b)=>a+b,0),nutrientResidual:sum(layers,"nutrients")-sum(next,"nutrients")-runoffNutrients-solute};
}
