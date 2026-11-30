import {generationStream,weightedIndex} from "./generation-seeds.mjs";
const label=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
// Finite-domain binary compatibility and global count/budget constraints.
// Exact search, MRV + forward checking. Every compatibility/limit evaluation
// spends an explicit work unit. No partial assignment is returned as a solution.
export function solveContent(spec,{seed=1,maxWork=200000,maxNodes=10000}={}){
 const {values,variables,relations=[],limits=[]}=spec??{};
 if(!Array.isArray(values)||!values.length||values.length>256||!Array.isArray(variables)||!variables.length||variables.length>512||!Array.isArray(relations)||relations.length>8192||!Array.isArray(limits)||limits.length>64||!integer(maxWork,1,10000000)||!integer(maxNodes,1,1000000))throw Error("invalid constraint problem");
 const index=new Map(),weight=[],tags=[];
 for(const v of values){
  if(!label(v?.id)||index.has(v.id)||!integer(v.weight??1,1,1000000)||!Array.isArray(v.tags??[])||(v.tags??[]).length>128||(v.tags??[]).some(x=>!label(x)))throw Error("invalid value");
  index.set(v.id,index.size);weight.push(v.weight??1);tags.push(new Set(v.tags??[]))
 }
 const variableIndex=new Map(),domains=[];
 for(const v of variables){
  if(!label(v?.id)||variableIndex.has(v.id)||!Array.isArray(v.domain)||!v.domain.length||v.domain.length>values.length||new Set(v.domain).size!==v.domain.length||v.domain.some(x=>!index.has(x)))throw Error("invalid variable domain");
  variableIndex.set(v.id,variableIndex.size);domains.push(v.domain.map(x=>index.get(x)).sort((a,b)=>a-b))
 }
 const incident=domains.map(()=>[]),compiled=new Map();let pairCount=0;
 for(const r of relations){
  const a=variableIndex.get(r?.a),b=variableIndex.get(r?.b);
  if(a===undefined||b===undefined||a===b||!Array.isArray(r.allowed)||r.allowed.length>values.length**2)throw Error("invalid relation");
  let allowed=compiled.get(r.allowed);
  if(!allowed){pairCount+=r.allowed.length;if(pairCount>2000000)throw Error("relation table capacity");allowed=new Set();
   for(const pair of r.allowed){if(!Array.isArray(pair)||pair.length!==2||pair.some(x=>!index.has(x)))throw Error("invalid allowed pair");allowed.add(index.get(pair[0])*values.length+index.get(pair[1]))}compiled.set(r.allowed,allowed)
  }
  const row={a,b,allowed};incident[a].push(row);incident[b].push(row)
 }
 // Each limit defines a nonnegative integer cost per value (or a tag count).
 // Scope optional; global limits use all variables. Sum bounds prune partials.
 const normalized=limits.map(l=>{
  if(!l||!integer(l.min??0,0,1000000000)||!integer(l.max??1000000000,0,1000000000)||(l.min??0)>(l.max??1000000000)||(!label(l.tag)&&(!l.costs||Object.getPrototypeOf(l.costs)!==Object.prototype))||l.tag!==undefined&&l.costs!==undefined)throw Error("invalid limit");
  if(l.costs&&Object.entries(l.costs).some(([k,v])=>!index.has(k)||!integer(v,0,1000000)))throw Error("invalid limit cost");
  const scope=l.scope??variables.map(v=>v.id);
  if(!Array.isArray(scope)||scope.length>variables.length||new Set(scope).size!==scope.length||scope.some(x=>!variableIndex.has(x)))throw Error("invalid limit scope");
  return {min:l.min??0,max:l.max??1000000000,scope:scope.map(x=>variableIndex.get(x)),cost:values.map((v,i)=>l.tag!==undefined?Number(tags[i].has(l.tag)):(Object.hasOwn(l.costs,v.id)?l.costs[v.id]:0))}
 });
 const rng=generationStream(seed,"constraint-content"),state=domains.map(d=>d.slice()),trail=[];
 let work=0,nodes=0,backtracks=0,exhausted=false;
 const spend=()=>{if(work>=maxWork){exhausted=true;return false}work++;return true};
 const set=(i,d)=>{if(d.length!==state[i].length){trail.push([i,state[i]]);state[i]=d}};
 const undo=mark=>{while(trail.length>mark){const [i,d]=trail.pop();state[i]=d}};
 function propagate(){
  // Fixed-point arc consistency, including reverse directed compatibility.
  // Limits use sound min/max bounds over domains; no claim of full GAC.
  let changed=true;
  while(changed){
   const mark=trail.length;
   for(let a=0;a<state.length;a++){
    if(!state[a].length)return false;
    for(const r of incident[a]){
     const b=r.a===a?r.b:r.a,forward=r.a===a,kept=[];
     for(const x of state[a]){
      let ok=false;
      for(const y of state[b]){
       if(!spend())return false;
       if(r.allowed.has(forward?x*values.length+y:y*values.length+x)){ok=true;break}
      }
      if(ok)kept.push(x)
     }
     set(a,kept);if(!kept.length)return false
    }
   }
   for(const l of normalized){
    let low=0,high=0;const bounds=[];
    for(const i of l.scope){
     let min=Infinity,max=-Infinity;
     for(const x of state[i]){if(!spend())return false;min=Math.min(min,l.cost[x]);max=Math.max(max,l.cost[x])}
     low+=min;high+=max;bounds.push([i,min,max])
    }
    if(low>l.max||high<l.min)return false;
    for(const [i,min,max] of bounds){
     const kept=[];
     for(const x of state[i]){if(!spend())return false;if(low-min+l.cost[x]<=l.max&&high-max+l.cost[x]>=l.min)kept.push(x)}
     set(i,kept);if(!kept.length)return false
    }
   }
   changed=trail.length!==mark
  }
  return true
 }
 function search(){
  if(nodes>=maxNodes){exhausted=true;return false}nodes++;
  if(!propagate())return false;
  let next=-1;for(let i=0;i<state.length;i++)if(state[i].length>1&&(next<0||state[i].length<state[next].length))next=i;
  if(next<0)return true;
  const choices=state[next].slice();
  while(choices.length&&!exhausted){
   const k=weightedIndex(rng,choices.map(x=>weight[x])),x=choices.splice(k,1)[0],mark=trail.length;
   set(next,[x]);if(search())return true;undo(mark);backtracks++
  }
  return false
 }
 const ok=search();
 return {status:ok?"solved":exhausted?"budget":"unsatisfiable",assignment:ok?variables.map((v,i)=>({id:v.id,value:values[state[i][0]].id})):null,work,nodes,backtracks}
}
