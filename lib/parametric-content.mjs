import {generationStream,weightedIndex} from "./generation-seeds.mjs";
import {fingerprint} from "./simulation.mjs";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(x);
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const plain=x=>x!==null&&typeof x==="object"&&Object.getPrototypeOf(x)===Object.prototype;
const copy=x=>structuredClone(x);
// Named distributions and affine dependencies. Independent random streams;
// no eval, executable template expressions, or implicit game semantics.
export function sampleParameters(definitions,{seed=1,overrides={}}={}){
 if(!Array.isArray(definitions)||definitions.length>256||!plain(overrides))throw Error("invalid parameter definitions");
 fingerprint(definitions);fingerprint(overrides);
 const defs=new Map(),result=new Map();
 for(const d of definitions){
  if(!id(d?.id)||defs.has(d.id)||!["choice","integer","uniform","derived"].includes(d.kind))throw Error("invalid parameter");
  if(d.kind==="choice"){
   if(!Array.isArray(d.values)||!d.values.length||d.values.length>1000||d.values.some(v=>!plain(v)||!Object.hasOwn(v,"value")||!int(v.weight??1,0,1000000))||!d.values.some(v=>(v.weight??1)>0)||new Set(d.values.map(v=>fingerprint(v.value))).size!==d.values.length)throw Error("invalid choice domain")
  }else if(d.kind==="integer"){
   if(!int(d.min,-1000000000,1000000000)||!int(d.max,d.min,1000000000)||!int(d.step??1,1,1000000000))throw Error("invalid integer domain")
  }else if(d.kind==="uniform"){
   if(!finite(d.min)||!finite(d.max)||d.min>d.max||!finite(d.max-d.min))throw Error("invalid uniform domain")
  }else{
   if(!Array.isArray(d.terms)||!d.terms.length||d.terms.length>64||d.terms.some(t=>!id(t?.parameter)||!finite(t.scale??1))||!finite(d.offset??0)||d.clamp!==undefined&&(!Array.isArray(d.clamp)||d.clamp.length!==2||!d.clamp.every(finite)||d.clamp[0]>d.clamp[1]))throw Error("invalid derived domain")
  }
  defs.set(d.id,d)
 }
 for(const k of Object.keys(overrides))if(!defs.has(k)||defs.get(k).kind==="derived")throw Error("unknown or derived override");
 for(const d of defs.values())if(d.kind==="derived"&&d.terms.some(t=>!defs.has(t.parameter)))throw Error("unknown parameter dependency");
 const pending=new Set(defs.keys());
 while(pending.size){
  const ready=[...pending].filter(k=>{const d=defs.get(k);return d.kind!=="derived"||d.terms.every(t=>result.has(t.parameter))}).sort();
  if(!ready.length)throw Error("cyclic parameter dependency");
  for(const k of ready){
   const d=defs.get(k),rng=generationStream(seed,"parameter",k),provided=Object.hasOwn(overrides,k);let value;
   if(d.kind==="choice"){
    if(provided){const wanted=fingerprint(overrides[k]),v=d.values.find(x=>fingerprint(x.value)===wanted&&(x.weight??1)>0);if(!v)throw Error("invalid override "+k);value=copy(v.value)}
    else value=copy(d.values[weightedIndex(rng,d.values.map(x=>x.weight??1))].value)
   }else if(d.kind==="integer"){
    const step=d.step??1;
    value=provided?overrides[k]:d.min+step*rng.int(Math.floor((d.max-d.min)/step)+1);
    if(!int(value,d.min,d.max)||(value-d.min)%step!==0)throw Error("invalid override "+k)
   }else if(d.kind==="uniform"){
    value=provided?overrides[k]:d.min+(d.max-d.min)*rng.next();
    if(!finite(value)||value<d.min||value>d.max)throw Error("invalid override "+k)
   }else{
    value=d.offset??0;
    for(const t of d.terms){const v=result.get(t.parameter);if(!finite(v))throw Error("nonnumeric dependency "+t.parameter);value+=v*(t.scale??1);if(!finite(value))throw Error("derived overflow")}
    if(d.clamp)value=Math.max(d.clamp[0],Math.min(d.clamp[1],value))
   }
   result.set(k,value);pending.delete(k)
  }
 }
 return Object.fromEntries(result)
}
// Replace exact tagged nodes with detached JSON values. No string interpolation;
// output preserves numbers, booleans, lists and records as their actual types.
export function instantiateTemplate(template,parameters,{maxNodes=100000,maxDepth=64}={}){
 if(!plain(parameters)||!int(maxNodes,1,1000000)||!int(maxDepth,0,128))throw Error("invalid template settings");
 let nodes=0;
 function walk(v,depth,substitute=true){
  if(++nodes>maxNodes||depth>maxDepth)throw Error("template expansion budget");
  if(v===null||typeof v==="string"||typeof v==="boolean"||finite(v))return v;
  if(Array.isArray(v)){if(Object.keys(v).length!==v.length)throw Error("invalid template array");return v.map(x=>walk(x,depth+1,substitute))}
  if(!plain(v))throw Error("non-JSON template");
  if(substitute&&Object.hasOwn(v,"$parameter")){
   if(Object.keys(v).length!==1||!id(v.$parameter)||!Object.hasOwn(parameters,v.$parameter))throw Error("invalid parameter placeholder");
   return walk(parameters[v.$parameter],depth+1,false)
  }
  return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x,depth+1,substitute)]))
 }
 return walk(template,0)
}
