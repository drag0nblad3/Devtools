import {fingerprint} from "./simulation.mjs";
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const copy=v=>structuredClone(v);
// Exact BFS on a consumer-defined finite state graph, not a guessed game solver.
// Transition generator and goal predicate are pure trusted callbacks.
// Return a witness sequence or an explicit proof/budget distinction.
export function searchReachability(initial,{goal,transitions,maxStates=10000,maxEdges=100000}={}){
 if(typeof goal!=="function"||typeof transitions!=="function"||!int(maxStates,1,1000000)||!int(maxEdges,1,10000000))throw Error("invalid reachability configuration");
 const key=fingerprint(initial),records=[{state:copy(initial),parent:-1,action:null}],seen=new Set([key]);let edges=0,expanded=0;
 const result=(status,i=-1)=>{
  const witness=[];let end=null;
  if(i>=0){end=copy(records[i].state);for(let j=i;records[j].parent>=0;j=records[j].parent)witness.push(copy(records[j].action));witness.reverse()}
  return {status,witness,end,states:records.length,expanded,edges}
 };
 for(let i=0;i<records.length;i++){
  const state=records[i].state,done=goal(copy(state));
  if(typeof done!=="boolean")throw Error("invalid goal receipt");
  if(done)return result("reachable",i);
  const next=transitions(copy(state));expanded++;
  if(!Array.isArray(next)||next.length>10000)throw Error("invalid transitions");
  for(const n of next){
   if(edges>=maxEdges)return result("budget");
   edges++;
   if(!n||!Object.hasOwn(n,"state")||!Object.hasOwn(n,"action"))throw Error("invalid transition");
   const k=fingerprint(n.state);fingerprint(n.action);
   if(seen.has(k))continue;
   if(records.length>=maxStates)return result("budget");
   seen.add(k);records.push({state:copy(n.state),action:copy(n.action),parent:i})
  }
 }
 return result("unreachable")
}
// Monotonic capabilities on a directed graph; no consumable keys, toggles or
// resource changes. Those require the general state search above.
export function capabilityReachability({nodes,edges,start,goal,initial=[]},{maxStates=10000,maxEdges=100000}={}){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>4096||!Array.isArray(edges)||edges.length>16384||!Array.isArray(initial)||initial.length>256||initial.some(x=>!id(x)))throw Error("invalid capability graph");
 const map=new Map(),adj=new Map();
 for(const n of nodes){if(!id(n?.id)||map.has(n.id)||!Array.isArray(n.grants??[])||(n.grants??[]).length>256||(n.grants??[]).some(x=>!id(x)))throw Error("invalid capability node");map.set(n.id,[...new Set(n.grants??[])]);adj.set(n.id,[])}
 if(!map.has(start)||!map.has(goal))throw Error("unknown endpoint");
 const ids=new Set();
 for(const e of edges){if(!id(e?.id)||ids.has(e.id)||!map.has(e.from)||!map.has(e.to)||!Array.isArray(e.requires??[])||(e.requires??[]).length>256||(e.requires??[]).some(x=>!id(x)))throw Error("invalid capability edge");ids.add(e.id);adj.get(e.from).push({id:e.id,to:e.to,requires:[...new Set(e.requires??[])]})}
 const capabilities=new Set([...initial,...[...map.values()].flat()]);if(capabilities.size>256)throw Error("capability capacity");
 const grant=(list,node)=>[...new Set([...list,...map.get(node)])].sort();
 return searchReachability({node:start,capabilities:grant(initial,start)},{
  maxStates,maxEdges,goal:s=>s.node===goal,
  transitions:s=>adj.get(s.node).filter(e=>e.requires.every(k=>s.capabilities.includes(k))).map(e=>({action:e.id,state:{node:e.to,capabilities:grant(s.capabilities,e.to)}}))
 })
}
