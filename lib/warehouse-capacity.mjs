// Allocate space to incoming lots before arrival; explicit reservations
// and overflow. Unit volume is integer; no physical packing model.
export function reserveWarehouse({warehouses,requests,maxChecks=1000000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(warehouses)||warehouses.length>100000||!Array.isArray(requests)||requests.length>100000||!qty(maxChecks))throw Error("invalid warehouse");
 const rows=new Map(),ids=new Set(),receipts=[];
 for(const w of warehouses){if(!w||!tag(w.id)||rows.has(w.id)||!qty(w.capacity)||!qty(w.occupied)||!qty(w.reserved)||!qty(w.occupied+w.reserved))throw Error("invalid storage");rows.set(w.id,{...w})}
 for(const r of requests){if(!r||!tag(r.id)||ids.has(r.id)||!rows.has(r.warehouse)||!qty(r.quantity)||!qty(r.unitVolume)||!r.unitVolume||!Number.isFinite(r.priority??0))throw Error("invalid storage request");ids.add(r.id)}
 let checks=0;
 for(const r of [...requests].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){if(checks>=maxChecks)break;checks++;const w=rows.get(r.warehouse),space=Math.max(0,w.capacity-w.occupied-w.reserved),quantity=Math.min(r.quantity,Math.floor(space/r.unitVolume)),volume=quantity*r.unitVolume;w.reserved+=volume;receipts.push({id:r.id,warehouse:r.warehouse,quantity,unmet:r.quantity-quantity,volume})}
 return {status:checks<requests.length?"budget":"complete",warehouses:[...rows.values()],receipts,checks};
}
