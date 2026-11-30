// Dispatch integer generator batches from opening fuel and explicit load
// targets. Output energy cannot be reused as fuel in this call.
export function dispatchGenerators({inventory,generators,demand,maxBatches=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(inventory)||inventory.length>100000||!Array.isArray(generators)||generators.length>100000||!q(demand)||!q(maxBatches))throw Error("invalid energy dispatch");
 const stock=new Map(),ids=new Set(),receipts=[];
 for(const g of inventory){if(!g||!t(g.id)||stock.has(g.id)||!q(g.quantity))throw Error("invalid fuel");stock.set(g.id,g.quantity)}
 for(const g of generators){if(!g||!t(g.id)||ids.has(g.id)||!t(g.fuel)||!q(g.fuelPerBatch)||!g.fuelPerBatch||!q(g.energyPerBatch)||!g.energyPerBatch||!q(g.capacity)||!Number.isFinite(g.priority??0))throw Error("invalid generator");ids.add(g.id)}
 let energy=0,used=0;
 for(const g of [...generators].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  const n=Math.min(g.capacity,maxBatches-used,Math.floor((stock.get(g.fuel)??0)/g.fuelPerBatch),Math.ceil(Math.max(0,demand-energy)/g.energyPerBatch)),fuel=n*g.fuelPerBatch,output=n*g.energyPerBatch;
  if(!q(output)||!q(energy+output))throw Error("energy overflow");stock.set(g.fuel,(stock.get(g.fuel)??0)-fuel);used+=n;energy+=output;receipts.push({id:g.id,batches:n,fuel,energy:output});
 }
 return {inventory:[...stock].map(([id,quantity])=>({id,quantity})),energy,unmet:Math.max(0,demand-energy),surplus:Math.max(0,energy-demand),receipts,used};
}
