// Compare validated registry snapshots by typed ID and field. No implicit
// migration, patch application or inference of semantic equivalence.
const plain=v=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const cmp=(a,b)=>a<b?-1:a>b?1:0;
function canonical(v,depth=0){
 if(depth>64)throw Error("content value nesting budget");
 if(v===null||typeof v==="string"||typeof v==="boolean"||Number.isFinite(v))return JSON.stringify(v);
 if(Array.isArray(v)){if(Object.keys(v).length!==v.length||v.some((_,i)=>!Object.hasOwn(v,i)))throw Error("invalid content array");return "["+v.map(x=>canonical(x,depth+1)).join(",")+"]"}
 if(!plain(v))throw Error("invalid content value");
 return "{"+Object.keys(v).sort(cmp).map(k=>JSON.stringify(k)+":"+canonical(v[k],depth+1)).join(",")+"}";
}
export function diffContentSnapshots({before,after,maxRecords=100000,maxChanges=1000}){
 if(![maxRecords,maxChanges].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000))throw Error("invalid content diff budget");
 function index(s){
  if(!s||!Array.isArray(s.groups)||s.groups.length>256)throw Error("invalid content snapshot");
  const map=new Map(),types=new Set();
  for(const g of s.groups){if(!g||typeof g.type!=="string"||!g.type||types.has(g.type)||!Array.isArray(g.records))throw Error("invalid content group");types.add(g.type);for(const r of g.records){if(!plain(r)||typeof r.id!=="string"||!r.id)throw Error("invalid content record");const k=JSON.stringify([g.type,r.id]);if(map.has(k)||map.size>=maxRecords)throw Error("content record budget or duplicate");map.set(k,r)}}
  return map;
 }
 const a=index(before),b=index(after),keys=[...new Set([...a.keys(),...b.keys()])].sort(cmp),counts={added:0,removed:0,modified:0,unchanged:0},changes=[];
 for(const k of keys){
  const old=a.get(k),next=b.get(k),[type,id]=JSON.parse(k);
  if(!old||!next){const kind=old?"removed":"added";counts[kind]++;if(changes.length<maxChanges)changes.push({type,id,kind});continue}
  const fields=[...new Set([...Object.keys(old),...Object.keys(next)])].sort(cmp).filter(f=>Object.hasOwn(old,f)!==Object.hasOwn(next,f)||canonical(old[f])!==canonical(next[f]));
  if(!fields.length){counts.unchanged++;continue}counts.modified++;if(changes.length<maxChanges)changes.push({type,id,kind:"modified",fields});
 }
 return {counts,changes,omitted:counts.added+counts.removed+counts.modified-changes.length};
}
