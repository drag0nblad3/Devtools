// Append-only bounded historical records with stable IDs and causal parents.
// No automatic pruning; return explicit budget status before losing history.
export function appendHistory({records,events,maxRecords=1000000}){
 const qty=v=>Number.isSafeInteger(v)&&v>=0,tag=v=>typeof v==="string"&&v.length>0;
 if(!Array.isArray(records)||!Array.isArray(events)||events.length>100000||!qty(maxRecords)||records.length>maxRecords)throw Error("invalid history");
 const rows=new Map(),receipts=[];
 function validate(e){if(!e||!tag(e.id)||!qty(e.tick)||!tag(e.kind)||!Array.isArray(e.actors)||e.actors.length>1000||!e.actors.every(tag)||!Array.isArray(e.causes)||e.causes.length>1000||new Set(e.causes).size!==e.causes.length||!e.causes.every(tag)||typeof e.summary!=="string"||e.summary.length>16384)throw Error("invalid historical event")}
 function copy(e){return {...e,actors:e.actors.slice(),causes:e.causes.slice()}}
 for(const e of records){validate(e);if(rows.has(e.id)||e.causes.some(id=>!rows.has(id)||rows.get(id).tick>e.tick))throw Error("invalid historical provenance");rows.set(e.id,copy(e))}
 for(const e of events){validate(e);const status=rows.has(e.id)?"duplicate":e.causes.some(id=>!rows.has(id)||rows.get(id).tick>e.tick)?"missing_cause":rows.size>=maxRecords?"budget":"recorded";if(status==="recorded")rows.set(e.id,copy(e));receipts.push({id:e.id,status})}
 return {records:[...rows.values()],receipts};
}
