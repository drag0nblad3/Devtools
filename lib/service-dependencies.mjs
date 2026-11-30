// Directed acyclic service dependencies; each asset supplies at most its
// own effective capacity and the weakest prerequisite availability fraction.
// This is availability propagation, not shared resource allocation.
export function evaluateServices({services,maxLinks=1000000}){
 if(!Array.isArray(services)||services.length>100000||!Number.isSafeInteger(maxLinks)||maxLinks<0)throw Error("invalid services");
 const rows=new Map(),outgoing=new Map(),incoming=new Map(),result=new Map(),queue=[];
 const val=v=>Number.isFinite(v)&&v>=0&&v<=1e12;
 for(const s of services){
  if(!s||typeof s.id!=="string"||!s.id||rows.has(s.id)||!val(s.capacity)||!val(s.demand)||!Array.isArray(s.requires??[])||(s.requires??[]).length>10000)throw Error("invalid service");
  rows.set(s.id,s);outgoing.set(s.id,[]);incoming.set(s.id,0);
 }
 let links=0;
 for(const s of services){
  const seen=new Set();
  for(const d of s.requires??[]){
   if(!d||!rows.has(d.id)||d.id===s.id||seen.has(d.id)||!Number.isFinite(d.minimum)||d.minimum<=0||d.minimum>1e12)throw Error("invalid dependency");
   seen.add(d.id);outgoing.get(d.id).push(s.id);incoming.set(s.id,incoming.get(s.id)+1);links++;
  }
 }
 if(links>maxLinks)return {status:"budget",services:[],links};
 for(const [id,count] of incoming)if(!count)queue.push(id);
 for(let head=0;head<queue.length;head++){
  const id=queue[head],s=rows.get(id);let multiplier=1;const limiting=[];
  for(const d of s.requires??[]){const ratio=Math.min(1,result.get(d.id).available/d.minimum);if(ratio<1)limiting.push({id:d.id,ratio});multiplier=Math.min(multiplier,ratio)}
  const available=s.capacity*multiplier,served=Math.min(available,s.demand);
  result.set(id,{id,available,served,unmet:s.demand-served,coverage:s.demand?served/s.demand:1,multiplier,limiting});
  for(const child of outgoing.get(id)){const n=incoming.get(child)-1;incoming.set(child,n);if(n===0)queue.push(child)}
 }
 if(result.size!==rows.size)return {status:"cycle",services:[],unresolved:[...rows.keys()].filter(id=>!result.has(id)),links};
 return {status:"complete",services:services.map(s=>result.get(s.id)),links};
}
