import {fingerprint} from "./simulation.mjs";
const int=n=>Number.isSafeInteger(n)&&n>=0;
const type=v=>v===null?"null":Array.isArray(v)?"array":typeof v;
const esc=k=>String(k).replaceAll("~","~0").replaceAll("/","~1");
// Bounded diagnostic comparison of trusted JSON state. No whole subtree dumps.
export function diffState(a,b,{maxNodes=100000,maxDifferences=32,maxDepth=64,includeValues=false}={}){
 if(!int(maxNodes)||maxNodes<1||maxNodes>1000000||!int(maxDifferences)||maxDifferences<1||maxDifferences>10000||!int(maxDepth)||maxDepth<1||maxDepth>256||typeof includeValues!=="boolean")throw Error("invalid diff budget");
 const stack=[{a,b,path:"",depth:0,hasA:true,hasB:true}],differences=[];let nodes=0,limited=false;
 const descriptor=(v,present)=>!present?{type:"missing"}:{type:type(v),...(includeValues&&(v===null||["number","boolean","string"].includes(typeof v))?{value:typeof v==="string"?v.slice(0,160):v}:{})};
 const push=(n,reason)=>differences.push({path:n.path,reason,before:descriptor(n.a,n.hasA),after:descriptor(n.b,n.hasB)});
 while(stack.length){
  if(nodes>=maxNodes||differences.length>=maxDifferences){limited=true;break}
  const n=stack.pop();nodes++;
  if(n.iterator){
   const item=n.iterator.next();if(!item.done){stack.push(n);stack.push(item.value)}
   continue
  }
  if(!n.hasA||!n.hasB){push(n,n.hasA?"removed":"added");continue}
  if(n.a===n.b)continue;
  const ta=type(n.a),tb=type(n.b);
  if(ta!==tb){push(n,"type");continue}
  if(ta!=="array"&&ta!=="object"){push(n,"value");continue}
  if(n.depth>=maxDepth){limited=true;continue}
  // Enumerate lazily; deterministic object key order costs a bounded source key scan.
  // A very large immediate container is reported incomplete rather than enqueued wholesale.
  const ka=ta==="array"?n.a.length:Object.keys(n.a).length,kb=tb==="array"?n.b.length:Object.keys(n.b).length;
  if(ka+kb>maxNodes*2){limited=true;continue}
  function* children(){
   if(ta==="array"){
    for(let i=0;i<Math.max(ka,kb);i++)yield {a:n.a[i],b:n.b[i],hasA:i<ka,hasB:i<kb,path:n.path+"/"+i,depth:n.depth+1}
   }else{
    const keys=[...new Set([...Object.keys(n.a),...Object.keys(n.b)])].sort();
    for(const k of keys)yield {a:Object.hasOwn(n.a,k)?n.a[k]:undefined,b:Object.hasOwn(n.b,k)?n.b[k]:undefined,hasA:Object.hasOwn(n.a,k),hasB:Object.hasOwn(n.b,k),path:n.path+"/"+esc(k),depth:n.depth+1}
   }
  }
  stack.push({iterator:children()})
 }
 return {status:limited?"budget":differences.length?"different":"equal",nodes,differences}
}
// Hashes refer to completed steps in strict order, not asynchronous wall time.
export function firstReplayDivergence(a,b){
 const validate=rows=>{
  if(!Array.isArray(rows)||rows.length>1000000)throw Error("invalid replay trace");
  let prior=-1;
  for(const r of rows){if(!r||!int(r.step)||r.step<=prior||typeof r.hash!=="string"||!/^[a-f0-9]{64}$/.test(r.hash))throw Error("invalid replay row");prior=r.step}
 };
 validate(a);validate(b);
 let i=0;while(i<a.length&&i<b.length){
  if(a[i].step!==b[i].step)return {status:"unaligned",lastMatchingStep:i?a[i-1].step:null,beforeStep:a[i].step,afterStep:b[i].step};
  if(a[i].hash!==b[i].hash)return {status:"diverged",step:a[i].step,lastMatchingStep:i?a[i-1].step:null,beforeHash:a[i].hash,afterHash:b[i].hash};
  i++
 }
 if(a.length!==b.length)return {status:"length_mismatch",lastMatchingStep:i?a[i-1].step:null,beforeStep:a[i]?.step??null,afterStep:b[i]?.step??null};
 return {status:"equal",lastMatchingStep:i?a[i-1].step:null}
}
export function inspectReplayState(before,after,options={}){
 // Explicit validation and hashes distinguish true equality from truncated diagnostics.
 const beforeHash=fingerprint(before),afterHash=fingerprint(after);
 return {beforeHash,afterHash,...(beforeHash===afterHash?{status:"equal",nodes:0,differences:[]}:diffState(before,after,options))}
}
