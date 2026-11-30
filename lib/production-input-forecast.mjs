// Bounded upstream bill expansion through explicit single-output recipes.
// Demand is netted against opening stock once; cycles are rejected.
export function forecastProductionInputs({demands,stock,recipes,maxChecks=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(demands)||demands.length>100000||!Array.isArray(stock)||stock.length>100000||!Array.isArray(recipes)||recipes.length>100000||!qty(maxChecks))throw Error("invalid input forecast");
 const goods=new Map(),rules=new Map(),wanted=new Map(),nodes=new Set(),indegree=new Map(),edges=new Map();
 function add(m,id,n){const v=(m.get(id)??0)+n;if(!qty(v))throw Error("bill overflow");m.set(id,v)}
 function node(id){if(!nodes.has(id)){nodes.add(id);indegree.set(id,0);edges.set(id,[])}}
 for(const s of stock){if(!s||!tag(s.id)||goods.has(s.id)||!qty(s.quantity))throw Error("invalid stock");goods.set(s.id,s.quantity);node(s.id)}
 for(const d of demands){if(!d||!tag(d.id)||!qty(d.quantity))throw Error("invalid demand");add(wanted,d.id,d.quantity);node(d.id)}
 for(const r of recipes){if(!r||!tag(r.output)||rules.has(r.output)||!qty(r.quantity)||!r.quantity||!Array.isArray(r.inputs)||!r.inputs.length||r.inputs.length>10000)throw Error("invalid recipe");rules.set(r.output,r);node(r.output);const seen=new Set();for(const i of r.inputs){if(!i||!tag(i.id)||seen.has(i.id)||!qty(i.quantity)||!i.quantity)throw Error("invalid input");seen.add(i.id);node(i.id);edges.get(r.output).push(i.id);indegree.set(i.id,indegree.get(i.id)+1)}}
 const queue=[...nodes].filter(id=>!indegree.get(id));for(let i=0;i<queue.length;i++)for(const to of edges.get(queue[i])){const n=indegree.get(to)-1;indegree.set(to,n);if(!n)queue.push(to)}
 if(queue.length!==nodes.size)return {status:"cycle",orders:[],shortages:[]};
 const orders=[],shortages=[],allocations=[];let checks=0;
 for(const id of queue){if(checks+1+edges.get(id).length>maxChecks)return {status:"budget",orders:[],shortages:[],checks};checks+=1+edges.get(id).length;
  const demand=wanted.get(id)??0,available=goods.get(id)??0,used=Math.min(demand,available),missing=demand-used;if(demand)allocations.push({id,demand,used,missing});if(!missing)continue;
  const r=rules.get(id);if(!r){shortages.push({id,quantity:missing});continue}const batches=Math.ceil(missing/r.quantity);if(!qty(batches*r.quantity))throw Error("output overflow");orders.push({id,batches,output:batches*r.quantity,surplus:batches*r.quantity-missing});
  for(const i of r.inputs)add(wanted,i.id,batches*i.quantity)
 }
 return {status:"complete",orders:orders.reverse(),shortages,allocations,checks};
}
