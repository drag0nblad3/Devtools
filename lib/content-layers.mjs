// Explicit ordered content overlays. Reuse ContentRegistry for schema and
// reference validation; this module owns only composition and provenance.
// No implicit field merging, wildcard edits, file loading or code execution.
const id=v=>typeof v==="string"&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,159}$/.test(v);
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const copy=v=>structuredClone(v);
const key=(type,id)=>JSON.stringify([type,id]);
export function composeContentLayers({groups,layers,maxRecords=100000,maxOperations=100000}){
 if(!Array.isArray(groups)||groups.length>256||!Array.isArray(layers)||layers.length>1024||![maxRecords,maxOperations].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000))throw Error("invalid content layers");
 const types=new Map(),rows=new Map(),origins=new Map(),layerIds=new Set();
 for(const g of groups){if(!g||!id(g.type)||types.has(g.type)||!Array.isArray(g.records))throw Error("invalid base group");types.set(g.type,true);
  for(const r of g.records){if(!plain(r)||!id(r.id)||rows.has(key(g.type,r.id)))throw Error("invalid base record");if(rows.size>=maxRecords)throw Error("record budget");const k=key(g.type,r.id);rows.set(k,copy(r));origins.set(k,"base")}
 }
 let operations=0;const changes=[];
 for(const layer of layers){
  if(!layer||!id(layer.id)||layer.id==="base"||layerIds.has(layer.id)||!Array.isArray(layer.operations)||layer.operations.length>maxOperations-operations)throw Error("invalid content layer");
  layerIds.add(layer.id);operations+=layer.operations.length;const seen=new Set();
  for(const op of layer.operations){
   if(!op||!id(op.type)||!id(op.id)||!["add","replace","remove"].includes(op.kind)||op.kind!=="remove"&&(!plain(op.record)||op.record.id!==op.id)||op.kind==="remove"&&Object.hasOwn(op,"record")||op.expectedOrigin!==undefined&&!id(op.expectedOrigin))throw Error("invalid content operation");
   const k=key(op.type,op.id),exists=rows.has(k);if(seen.has(k))throw Error("duplicate operation in layer");seen.add(k);
   if(op.kind==="add"?exists:!exists)return {status:"conflict",layer:layer.id,type:op.type,id:op.id,reason:exists?"already_exists":"missing_record"};
   if(op.expectedOrigin!==undefined&&origins.get(k)!==op.expectedOrigin)return {status:"conflict",layer:layer.id,type:op.type,id:op.id,reason:"origin_mismatch"};
   const previous=origins.get(k)??null;
   if(op.kind==="remove"){rows.delete(k);origins.delete(k)}else{if(!exists&&rows.size>=maxRecords)throw Error("record budget");if(!types.has(op.type)&&types.size>=256)throw Error("type budget");types.set(op.type,true);rows.set(k,copy(op.record));origins.set(k,layer.id)}
   changes.push({layer:layer.id,type:op.type,id:op.id,kind:op.kind,previous});
  }
 }
 const result=new Map([...types.keys()].sort(cmp).map(t=>[t,[]])),provenance=[];
 for(const k of [...rows.keys()].sort(cmp)){const [type,id]=JSON.parse(k);result.get(type).push(rows.get(k));provenance.push({type,id,origin:origins.get(k)})}
 return {status:"composed",groups:[...result].map(([type,records])=>({type,records})),provenance,changes};
}
// Publish only after composition and the existing typed registry both accept.
// An optional expected revision prevents overwriting a changed live registry.
export function publishContentLayers({registry,expectedRevision,groups,layers,aliases=[],maxRecords,maxOperations}){
 if(!registry||typeof registry.replace!=="function"||!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw Error("invalid content publication");
 if(registry.revision!==expectedRevision)return {status:"stale",revision:registry.revision};
 const plan=composeContentLayers({groups,layers,maxRecords,maxOperations});if(plan.status!=="composed")return plan;
 const result=registry.replace(plan.groups,{aliases});
 return result.status==="published"?{...result,changes:plan.changes,provenance:plan.provenance}:result;
}
