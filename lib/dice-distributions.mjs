// Exact bounded convolution of independent weighted integer outcomes.
// Weights are integer multiplicities; return decimal BigInt counts for JSON.
export function convolveOutcomes({variables,maxStates=100000,maxChecks=2000000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(variables)||variables.length>1000||!q(maxStates)||!maxStates||!q(maxChecks))throw Error("invalid probability model");
 let dist=new Map([[0,1n]]),checks=0;
 for(const v of variables){
  if(!Array.isArray(v)||!v.length||v.length>10000)throw Error("invalid outcomes");
  for(const o of v)if(!o||!Number.isSafeInteger(o.value)||!q(o.weight)||!o.weight)throw Error("invalid outcome");
  const next=new Map();
  for(const [a,n] of dist)for(const o of v){
   if(checks>=maxChecks)return {status:"budget",outcomes:[],checks};checks++;
   const value=a+o.value;if(!Number.isSafeInteger(value))throw Error("outcome overflow");
   if(!next.has(value)&&next.size>=maxStates)return {status:"budget",outcomes:[],checks};
   next.set(value,(next.get(value)??0n)+n*BigInt(o.weight));
  }
  dist=next;
 }
 const total=[...dist.values()].reduce((s,n)=>s+n,0n);
 return {status:"complete",total:total.toString(),outcomes:[...dist].sort((a,b)=>a[0]-b[0]).map(([value,n])=>({value,count:n.toString(),probability:Number(n*1000000000000n/total)/1e12})),checks};
}
