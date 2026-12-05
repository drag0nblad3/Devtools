// Water ledger with explicit rain, infiltration, root uptake, evaporation,
// runoff and drainage. Competing demands are proportional, never negative.
export function soilWaterStep({water,capacity,rain=0,infiltration=1,evaporation=0,drainage=0,demands=[]}){
 const ok=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 if(![water,capacity,rain,evaporation,drainage].every(ok)||water>capacity||!Number.isFinite(infiltration)||infiltration<0||infiltration>1||!Array.isArray(demands)||demands.length>100000||!demands.every(ok))throw Error("invalid soil water");
 const incoming=Math.min(rain*infiltration,capacity-water),runoff=rain-incoming;
 let stock=water+incoming;
 const evaporated=Math.min(stock,evaporation);stock-=evaporated;
 const drained=Math.min(stock,drainage);stock-=drained;
 const total=demands.reduce((a,b)=>a+b,0),factor=total>stock?stock/total:1,uptake=demands.map(v=>v*factor),taken=uptake.reduce((a,b)=>a+b,0);
 stock=Math.max(0,stock-taken);
 return {water:stock,uptake,runoff,evaporated,drained,residual:water+rain-stock-taken-runoff-evaporated-drained};
}
