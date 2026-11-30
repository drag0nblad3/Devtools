// Deterministic noisy observations, bounded by explicit inspection labor.
// Outputs estimates and uncertainty intervals, not hidden condition.
export function inspectAssets({assets,requests,hours,seed=1,inspectionId}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
 if(!Array.isArray(assets)||assets.length>100000||!Array.isArray(requests)||requests.length>100000||!qty(hours)||!Number.isSafeInteger(seed)||typeof inspectionId!=="string"||!inspectionId)throw Error("invalid inspections");
 const rows=new Map(),seen=new Set(),observations=[];
 for(const a of assets){if(!a||typeof a.id!=="string"||!a.id||rows.has(a.id)||!unit(a.condition))throw Error("invalid inspection asset");rows.set(a.id,a.condition)}
 for(const q of requests){if(!q||!rows.has(q.asset)||seen.has(q.asset)||!qty(q.hours)||q.hours===0||!unit(q.error)||!Number.isFinite(q.priority??0))throw Error("invalid inspection request");seen.add(q.asset)}
 function draw(id){let h=(seed>>>0)^Math.imul(Math.floor(seed/4294967296),0x9e3779b1);for(const c of JSON.stringify([inspectionId,id]))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);return ((h^(h>>>15))>>>0)/4294967296}
 let hoursLeft=hours;const blocked=[];
 for(const q of [...requests].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.asset<b.asset?-1:a.asset>b.asset?1:0))){
  if(q.hours>hoursLeft){blocked.push(q.asset);continue}
  hoursLeft-=q.hours;const estimate=Math.max(0,Math.min(1,rows.get(q.asset)+(draw(q.asset)*2-1)*q.error));
  observations.push({asset:q.asset,estimate,lower:Math.max(0,estimate-q.error),upper:Math.min(1,estimate+q.error),inspectionId,hours:q.hours});
 }
 return {observations,blocked,hoursLeft};
}
