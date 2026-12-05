import {evaluateSupportPolygon} from "./support-polygon.mjs";
// Admit requested lifts only while remaining grounded contacts can support
// the explicit predicted center. Never fabricate a contact or move a foot.
export function admitSupportSteps({contacts,requests,center,minMargin=0,maxChecks=100000}){
 const t=x=>typeof x==="string"&&x.length>0,v=x=>Array.isArray(x)&&x.length===2&&x.every(Number.isFinite);
 if(!Array.isArray(contacts)||contacts.length>10000||!Array.isArray(requests)||requests.length>10000||!v(center)||!Number.isFinite(minMargin)||minMargin<0||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid step admission");
 const map=new Map(),seen=new Set(),receipts=[];let checks=0;
 for(const c of contacts){if(!c||!t(c.id)||map.has(c.id)||!v(c.position))throw Error("invalid contact");map.set(c.id,c.position)}
 for(const r of requests){if(!r||!t(r.id)||seen.has(r.id)||!map.has(r.id)||!Number.isFinite(r.priority??0))throw Error("invalid lift");seen.add(r.id)}
 for(const r of [...requests].sort((a,b)=>(b.priority??0)-(a.priority??0)||(a.id<b.id?-1:1))){
  if(checks+map.size>maxChecks)return {status:"budget",admitted:[],receipts:[],checks};
  checks+=map.size;const rest=[...map].filter(([id])=>id!==r.id),support=evaluateSupportPolygon({contacts:rest.map(([,p])=>p),center});
  const allowed=support.stable&&support.margin>=minMargin;if(allowed)map.delete(r.id);
  receipts.push({id:r.id,status:allowed?"admitted":"deferred",margin:support.margin})
 }
 return {status:"complete",admitted:receipts.filter(r=>r.status==="admitted").map(r=>r.id),receipts,remaining:[...map.keys()],checks};
}
