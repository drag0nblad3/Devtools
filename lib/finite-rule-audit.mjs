// Bounded exploration of a consumer-defined finite deterministic rule model.
// State key must encode all authoritative variables; no stochastic branching.
export function auditFiniteRules({initial,key,commands,step,invariant,terminal=()=>false,maxStates=10000,maxDepth=20,maxChecks=100000}){
 const q=x=>Number.isSafeInteger(x)&&x>=0;
 if(![key,commands,step,invariant,terminal].every(f=>typeof f==="function")||![maxStates,maxDepth,maxChecks].every(q)||!maxStates||maxDepth>1000)throw Error("invalid rule audit");
 const seen=new Set(),queue=[],deadEnds=[];let checks=0,depthLimited=false;
 function add(state,path){const id=key(state);if(typeof id!=="string"||!id||id.length>100000)throw Error("invalid state key");if(seen.has(id))return true;if(seen.size>=maxStates)return false;seen.add(id);queue.push({state,path});return true}
 const start=structuredClone(initial);if(invariant(structuredClone(start))!==true)return {status:"violation",witness:[],state:start,checks,states:0,deadEnds};add(start,[]);
 for(let i=0;i<queue.length;i++){const {state,path}=queue[i];if(terminal(structuredClone(state)))continue;if(path.length>=maxDepth){depthLimited=true;continue}
  const options=commands(structuredClone(state));if(!Array.isArray(options)||options.length>10000)throw Error("invalid rule commands");if(!options.length){if(deadEnds.length<100)deadEnds.push({path,state});continue}
  for(const action of options){if(checks>=maxChecks)return {status:"budget",checks,states:seen.size,deadEnds};checks++;const next=step(structuredClone(state),structuredClone(action)),trace=path.concat([structuredClone(action)]);if(invariant(structuredClone(next))!==true)return {status:"violation",witness:trace,state:next,checks,states:seen.size,deadEnds};if(!add(structuredClone(next),trace))return {status:"budget",checks,states:seen.size,deadEnds}}
 }
 return {status:depthLimited?"depth_limit":"complete",checks,states:seen.size,deadEnds};
}
