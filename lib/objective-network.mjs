import {generationStream,weightedIndex} from "./generation-seeds.mjs";
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const list=x=>Array.isArray(x)&&x.length<=256&&x.every(id)&&new Set(x).size===x.length;
// Bounded exact search over one-use action templates, monotonic capabilities,
// and integer resource costs. No inferred narrative or hidden rule execution.
export function generateObjectiveNetwork({tasks,initial=[],goals,required=[],budget=1000000000,minTasks=0,maxTasks=64,seed=1,maxWork=200000,maxNodes=10000}){
 if(!Array.isArray(tasks)||!tasks.length||tasks.length>256||!list(initial)||!list(goals)||!goals.length||!list(required)||!int(budget,0,1000000000)||!int(minTasks,0,64)||!int(maxTasks,minTasks,64)||!int(maxWork,1,10000000)||!int(maxNodes,1,1000000))throw Error("invalid objective network");
 const ids=new Set(),cap=new Set([...initial,...goals]),rows=[];
 for(const t of tasks){
  if(!id(t?.id)||ids.has(t.id)||!list(t.requires??[])||!list(t.grants??[])||!int(t.cost??0,0,1000000000)||!int(t.weight??1,1,1000000))throw Error("invalid task");
  ids.add(t.id);for(const k of [...(t.requires??[]),...(t.grants??[])])cap.add(k);
  rows.push({id:t.id,requires:[...(t.requires??[])].sort(),grants:[...(t.grants??[])].sort(),cost:t.cost??0,weight:t.weight??1})
 }
 if(cap.size>256||required.some(k=>!ids.has(k)))throw Error("invalid objective capabilities");
 rows.sort((a,b)=>a.id<b.id?-1:1);
 const rng=generationStream(seed,"objective-network"),known=new Set(initial),used=new Set(),path=[],memo=new Set();let work=0,nodes=0,exhausted=false;
 const spend=()=>{if(work>=maxWork){exhausted=true;return false}work++;return true};
 function search(remaining){
  if(nodes>=maxNodes){exhausted=true;return false}nodes++;
  if(path.length>=minTasks&&goals.every(g=>known.has(g))&&required.every(k=>used.has(k)))return true;
  if(path.length>=maxTasks)return false;
  // Monotonic capabilities and remaining cost are determined by the used
  // set, independent of order. Memoize only fully explored failed states.
  const key=JSON.stringify([...used].sort());if(memo.has(key))return false;
  const candidates=[];
  for(const t of rows){
   if(!spend())return false;
   if(!used.has(t.id)&&t.cost<=remaining&&t.requires.every(k=>known.has(k)))candidates.push(t)
  }
  while(candidates.length&&!exhausted){
   const k=weightedIndex(rng,candidates.map(t=>t.weight)),t=candidates.splice(k,1)[0],added=t.grants.filter(g=>!known.has(g));
   used.add(t.id);path.push(t);for(const g of added)known.add(g);
   if(search(remaining-t.cost))return true;
   for(const g of added)known.delete(g);path.pop();used.delete(t.id)
  }
  if(!exhausted)memo.add(key);
  return false
 }
 const ok=search(budget);
 if(!ok)return {status:exhausted?"budget":"unsatisfiable",tasks:null,nodes,work};
 // Produce a sufficient acyclic dependency graph from first providers.
 // A task may be executed in any topological order of these chosen edges.
 const providers=new Map(initial.map(k=>[k,null])),network=[];let spent=0;
 for(const t of path){
  const dependencies=[...new Set(t.requires.map(k=>providers.get(k)).filter(k=>k!==null))].sort();
  network.push({id:t.id,requires:t.requires,grants:t.grants,cost:t.cost,dependencies});
  spent+=t.cost;for(const k of t.grants)if(!providers.has(k))providers.set(k,t.id)
 }
 return {status:"complete",tasks:network,spent,remaining:budget-spent,capabilities:[...known].sort(),nodes,work}
}
