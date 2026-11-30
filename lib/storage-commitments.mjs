// Persistent named warehouse capacity commitments. Reserve, receive, release
// and withdraw explicitly; actual goods custody is maintained by caller.
export function settleStorage({warehouses,reservations=[],actions,maxActions=100000}){
 const qty=x=>Number.isSafeInteger(x)&&x>=0,tag=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(warehouses)||warehouses.length>100000||!Array.isArray(reservations)||reservations.length>1000000||!Array.isArray(actions)||actions.length>maxActions||!qty(maxActions))throw Error("invalid storage commitments");
 const rows=new Map(),book=new Map(),ids=new Set(),receipts=[];
 for(const w of warehouses){if(!w||!tag(w.id)||rows.has(w.id)||!qty(w.capacity)||!qty(w.occupied))throw Error("invalid warehouse");rows.set(w.id,{...w,reserved:0})}
 for(const r of reservations){if(!r||!tag(r.id)||book.has(r.id)||!rows.has(r.warehouse)||!qty(r.volume)||!r.volume||!["reserved","received","released"].includes(r.state)||r.state==="received"&&(!qty(r.received)||r.received>r.volume))throw Error("invalid reservation");book.set(r.id,{...r});if(r.state==="reserved"){const w=rows.get(r.warehouse);w.reserved+=r.volume;if(!qty(w.reserved))throw Error("reservation overflow")}}
 for(const a of actions){
  if(!a||!tag(a.id)||ids.has(a.id)||!["reserve","receive","release","withdraw"].includes(a.kind))throw Error("invalid storage action");ids.add(a.id);
  let status="committed";
  if(a.kind==="reserve"){
   if(!tag(a.reservation)||!rows.has(a.warehouse)||!qty(a.volume)||!a.volume)throw Error("invalid reserve");
   const w=rows.get(a.warehouse);status=book.has(a.reservation)?"exists":a.volume>Math.max(0,w.capacity-w.occupied-w.reserved)?"capacity":"committed";
   if(status==="committed"){w.reserved+=a.volume;book.set(a.reservation,{id:a.reservation,warehouse:w.id,volume:a.volume,state:"reserved"})}
  }else if(a.kind==="withdraw"){
   if(!rows.has(a.warehouse)||!qty(a.volume)||!a.volume)throw Error("invalid withdrawal");const w=rows.get(a.warehouse);
   status=a.volume>w.occupied?"stock":"committed";if(status==="committed")w.occupied-=a.volume;
  }else{
   if(!tag(a.reservation)||a.kind==="receive"&&!qty(a.volume))throw Error("invalid storage receipt");const r=book.get(a.reservation);
   status=!r?"unknown":r.state!=="reserved"?"already_closed":a.kind==="receive"&&a.volume>r.volume?"volume":"committed";
   if(status==="committed"){const w=rows.get(r.warehouse);w.reserved-=r.volume;if(a.kind==="receive"){if(!qty(w.occupied+a.volume))throw Error("occupancy overflow");w.occupied+=a.volume;r.received=a.volume;r.state="received"}else r.state="released"}
  }
  receipts.push({id:a.id,status});
 }
 return {warehouses:[...rows.values()],reservations:[...book.values()],receipts};
}
