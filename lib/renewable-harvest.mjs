// Explicit renewable stocks grow toward local carrying capacity, then compete
// for harvest. Resource production is bounded by stock and actual labor.
export function harvestRenewables({stocks,requests,hours,dt=1}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(stocks)||stocks.length>100000||!Array.isArray(requests)||requests.length>100000||!qty(hours)||!Number.isFinite(dt)||dt<0||dt>1e6)throw Error("invalid harvest");
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const s of stocks){
  if(!s||!tag(s.id)||rows.has(s.id)||!qty(s.stock)||!qty(s.capacity)||s.stock>s.capacity||!Number.isFinite(s.growth)||s.growth<0||s.growth>1e6||!Number.isFinite(s.carry??0)||(s.carry??0)<0||(s.carry??0)>=1)throw Error("invalid renewable stock");
  const raw=(s.capacity-s.stock)*(-Math.expm1(-s.growth*dt))+(s.carry??0),added=Math.min(s.capacity-s.stock,Math.floor(raw));
  rows.set(s.id,{...s,stock:s.stock+added,carry:s.stock+added===s.capacity?0:raw-Math.floor(raw),regenerated:added});
 }
 for(const q of requests){if(!q||!tag(q.id)||ids.has(q.id)||!rows.has(q.stock)||!qty(q.quantity)||!qty(q.hours)||!q.hours||!qty(q.reserve)||!Number.isFinite(q.priority??0))throw Error("invalid harvest request");ids.add(q.id)}
 let hoursLeft=hours;
 for(const q of [...requests].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  const s=rows.get(q.stock),quantity=Math.min(q.quantity,Math.max(0,s.stock-q.reserve),Math.floor(hoursLeft/q.hours));
  s.stock-=quantity;hoursLeft-=quantity*q.hours;receipts.push({id:q.id,stock:q.stock,quantity,unmet:q.quantity-quantity,hours:quantity*q.hours});
 }
 return {stocks:[...rows.values()],receipts,hoursLeft};
}
