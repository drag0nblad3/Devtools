// Explicit zoning/tenure/service checks before reserving a development slot.
// Does not build assets, take cash or grant legal rights.
export function planParcelDevelopment({parcels,proposals,maxChecks=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(parcels)||parcels.length>100000||!Array.isArray(proposals)||proposals.length>100000||!qty(maxChecks))throw Error("invalid parcel development");
 const rows=new Map(),seen=new Set(),approved=[],receipts=[];
 for(const p of parcels){
  if(!p||!tag(p.id)||rows.has(p.id)||!tag(p.controller)||!qty(p.area)||!qty(p.used)||p.used>p.area||!Array.isArray(p.uses)||!p.uses.every(tag)||!qty(p.service)||!qty(p.committedService)||p.committedService>p.service)throw Error("invalid parcel");
  rows.set(p.id,{...p});
 }
 for(const p of proposals){if(!p||!tag(p.id)||seen.has(p.id)||!rows.has(p.parcel)||!tag(p.actor)||!tag(p.use)||!qty(p.area)||!p.area||!qty(p.service)||typeof p.approved!=="boolean"||!Number.isFinite(p.priority??0))throw Error("invalid proposal");seen.add(p.id)}
 let checks=0;
 for(const p of [...proposals].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(checks>=maxChecks)break;checks++;const r=rows.get(p.parcel);
  const status=!p.approved||r.controller!==p.actor?"authority":!r.uses.includes(p.use)?"use":p.area>r.area-r.used?"space":p.service>r.service-r.committedService?"service":"reserved";
  if(status==="reserved"){r.used+=p.area;r.committedService+=p.service;approved.push({...p})}receipts.push({id:p.id,status});
 }
 return {status:checks<proposals.length?"budget":"complete",parcels:[...rows.values()],approved,receipts,checks};
}
