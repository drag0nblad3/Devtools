// Single-recipe-per-stage acyclic process graph. Evaluate sustained batch
// rates, scarce feedstocks and shared downstream demand in explicit order.
export function evaluateThroughput({sources,stages,maxChecks=1000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0,t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(sources)||sources.length>100000||!Array.isArray(stages)||stages.length>100000||!q(maxChecks))throw Error("invalid throughput");
 const stock=new Map(),ids=new Set(),producers=new Map(),byId=new Map(),adj=new Map(),incoming=new Map();
 for(const s of sources){if(!s||!t(s.id)||stock.has(s.id)||!q(s.quantity))throw Error("invalid source");stock.set(s.id,s.quantity)}
 for(const s of stages){if(!s||!t(s.id)||ids.has(s.id)||!q(s.capacity)||!q(s.demand)||!t(s.output)||producers.has(s.output)||!q(s.quantity)||!s.quantity||!Array.isArray(s.inputs)||!s.inputs.length||s.inputs.length>1000)throw Error("invalid stage");ids.add(s.id);producers.set(s.output,s.id);byId.set(s.id,s);adj.set(s.id,[]);incoming.set(s.id,0);const seen=new Set();for(const g of s.inputs){if(!g||!t(g.id)||seen.has(g.id)||!q(g.quantity)||!g.quantity)throw Error("invalid input");seen.add(g.id)}}
 for(const s of stages)for(const g of s.inputs){const p=producers.get(g.id);if(p!==undefined){adj.get(p).push(s.id);incoming.set(s.id,incoming.get(s.id)+1)}}
 const queue=stages.filter(s=>!incoming.get(s.id)).map(s=>s.id);
 for(let i=0;i<queue.length;i++)for(const id of adj.get(queue[i])){const n=incoming.get(id)-1;incoming.set(id,n);if(!n)queue.push(id)}
 if(queue.length!==stages.length)return {status:"cycle",stages:[],stock:[],checks:0};
 let checks=0;const results=[];
 for(const id of queue){const s=byId.get(id);if(checks+1+s.inputs.length>maxChecks)return {status:"budget",stages:[],stock:[],checks};checks+=1+s.inputs.length;
  let batches=Math.min(s.capacity,s.demand);for(const g of s.inputs)batches=Math.min(batches,Math.floor((stock.get(g.id)??0)/g.quantity));
  const limits=[];if(batches===s.capacity)limits.push("capacity");if(batches===s.demand)limits.push("demand");for(const g of s.inputs)if(Math.floor((stock.get(g.id)??0)/g.quantity)===batches)limits.push(g.id);
  for(const g of s.inputs)stock.set(g.id,(stock.get(g.id)??0)-batches*g.quantity);
  const output=batches*s.quantity,total=(stock.get(s.output)??0)+output;if(!q(output)||!q(total))throw Error("throughput overflow");stock.set(s.output,total);results.push({id,batches,output,unmet:s.demand-batches,limits});
 }
 return {status:"complete",stages:results,stock:[...stock].map(([id,quantity])=>({id,quantity})),checks};
}
