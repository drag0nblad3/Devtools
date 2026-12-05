// Explicit designer field contract and optimistic edit proposal for plain
// JSON-like records. No arbitrary property traversal or executing expressions.
export function inspectFields({record,fields,edits=[],expectedRevision,currentRevision}){
 const t=x=>typeof x==="string"&&x.length>0&&!["__proto__","prototype","constructor"].includes(x),q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!record||typeof record!=="object"||Array.isArray(record)||!Array.isArray(fields)||fields.length>10000||!Array.isArray(edits)||edits.length>10000||!q(expectedRevision)||!q(currentRevision))throw Error("invalid inspector");
 const map=new Map(),view=[],receipts=[],seen=new Set();
 function valid(v,f){if(f.type==="number")return typeof v==="number"&&Number.isFinite(v)&&v>=(f.min??-Infinity)&&v<=(f.max??Infinity);if(f.type==="boolean")return typeof v==="boolean";if(f.type==="string")return typeof v==="string"&&v.length<=(f.maxLength??4096);return f.options.includes(v)}
 for(const f of fields){if(!f||!t(f.id)||map.has(f.id)||!["number","boolean","string","enum"].includes(f.type)||typeof f.editable!=="boolean"||f.type==="enum"&&(!Array.isArray(f.options)||!f.options.length||!f.options.every(x=>typeof x==="string"))||f.type==="number"&&(f.min!==undefined&&!Number.isFinite(f.min)||f.max!==undefined&&!Number.isFinite(f.max)||(f.min??-Infinity)>(f.max??Infinity))||f.type==="string"&&f.maxLength!==undefined&&!q(f.maxLength))throw Error("invalid field");map.set(f.id,f);const value=Object.hasOwn(record,f.id)?record[f.id]:null;view.push({id:f.id,type:f.type,editable:f.editable,value:valid(value,f)?value:null,valid:valid(value,f)})}
 for(const e of edits){if(!e||!t(e.id)||seen.has(e.id)||!map.has(e.field))throw Error("invalid edit");seen.add(e.id);const f=map.get(e.field),status=expectedRevision!==currentRevision?"stale":!f.editable?"read_only":!valid(e.value,f)?"invalid":"proposed";receipts.push({id:e.id,field:e.field,status,...(status==="proposed"?{value:e.value}:{})})}
 return {fields:view,receipts,revision:currentRevision};
}
