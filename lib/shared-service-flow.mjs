// Priority allocation of shared utility capacity over explicit compatible links.
// A provider's service units cannot be promised to multiple consumers.
export function allocateServices({providers,consumers,links,maxChecks=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0;
 if(!Array.isArray(providers)||providers.length>100000||!Array.isArray(consumers)||consumers.length>100000||!Array.isArray(links)||links.length>1000000||!qty(maxChecks))throw Error("invalid shared services");
 const p=new Map(),c=new Map(),adj=new Map(),seen=new Set();
 for(const a of providers){if(!a||typeof a.id!=="string"||!a.id||p.has(a.id)||!qty(a.capacity))throw Error("invalid service provider");p.set(a.id,{...a,left:a.capacity})}
 for(const a of consumers){if(!a||typeof a.id!=="string"||!a.id||c.has(a.id)||!qty(a.demand)||!Number.isFinite(a.priority??0))throw Error("invalid service consumer");c.set(a.id,a);adj.set(a.id,[])}
 for(const l of links){
  if(!l||typeof l.id!=="string"||!l.id||seen.has(l.id)||!p.has(l.provider)||!c.has(l.consumer)||!qty(l.capacity)||!Number.isFinite(l.cost??0)||(l.cost??0)<0)throw Error("invalid service link");seen.add(l.id);adj.get(l.consumer).push(l);
 }
 const allocations=[],results=[];let checks=0,stop=false;
 for(const a of [...c.values()].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  let served=0;
  for(const l of adj.get(a.id).sort((a,b)=>(a.cost??0)-(b.cost??0)||(a.id<b.id?-1:1))){
   if(served===a.demand||stop)break;
   if(checks>=maxChecks){stop=true;break}checks++;
   const provider=p.get(l.provider),quantity=Math.min(a.demand-served,provider.left,l.capacity);
   if(!quantity)continue;provider.left-=quantity;served+=quantity;allocations.push({link:l.id,provider:l.provider,consumer:a.id,quantity});
  }
  results.push({id:a.id,served,unmet:a.demand-served,coverage:a.demand?served/a.demand:1});
 }
 return {status:stop?"budget":"complete",providers:[...p.values()].map(({left,...a})=>({...a,remaining:left})),consumers:results,allocations,checks};
}
