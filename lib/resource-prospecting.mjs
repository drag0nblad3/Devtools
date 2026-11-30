// Local observation of hidden deposits; returns noisy readings, never deposit IDs.
export function prospectResources({deposits,point,radius,seed=1,observationId="0",noise=.1,maxChecks=1000000}){
 const vec=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9);
 if(!Array.isArray(deposits)||!vec(point)||!Number.isFinite(radius)||radius<=0||!Number.isSafeInteger(seed)||typeof observationId!=="string"||!Number.isFinite(noise)||noise<0||noise>1||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid prospecting");
 if(deposits.length>maxChecks)return {status:"budget",readings:[]};
 const totals=new Map();
 for(const d of deposits){
  if(!d||!vec(d.at)||typeof d.resource!=="string"||!Number.isFinite(d.quantity)||d.quantity<0||d.quantity>1e15)throw Error("invalid deposit");
  const distance=Math.hypot(...point.map((v,i)=>v-d.at[i]));if(distance>=radius)continue;
  totals.set(d.resource,(totals.get(d.resource)??0)+d.quantity*(1-distance/radius)**2);
 }
 function random(key){let h=seed|0;for(const c of JSON.stringify([observationId,key]))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;return (h>>>0)/4294967296}
 return {status:"complete",readings:[...totals].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([resource,v])=>({resource,signal:v*(1+noise*(2*random(resource)-1))}))};
}
