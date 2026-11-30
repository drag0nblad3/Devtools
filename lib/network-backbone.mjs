import {Heap} from './pathfinding.mjs';

// Undirected candidate graph. Construction and traversal costs are independent.
export function selectNetwork({nodeCount,edges,budget=Infinity,maxShortcuts=0,minStretch=1.5,maxChecks=1000,maxExpansions=1000000}){
 if(!Number.isSafeInteger(nodeCount)||nodeCount<1||nodeCount>100000||!Array.isArray(edges)||edges.length>1000000||!(budget===Infinity||Number.isFinite(budget)&&budget>=0)||!Number.isSafeInteger(maxShortcuts)||maxShortcuts<0||!Number.isFinite(minStretch)||minStretch<1||!Number.isSafeInteger(maxChecks)||maxChecks<0||!Number.isSafeInteger(maxExpansions)||maxExpansions<0)throw Error("invalid network settings");
 const seen=new Set();
 const candidates=edges.map((e,index)=>{
  if(!e||!Number.isInteger(e.a)||!Number.isInteger(e.b)||e.a<0||e.b<0||e.a>=nodeCount||e.b>=nodeCount||e.a===e.b||!Number.isFinite(e.buildCost)||e.buildCost<=0||e.buildCost>1e12||!Number.isFinite(e.travelCost)||e.travelCost<=0||e.travelCost>1e12)throw Error("invalid edge");
  const a=Math.min(e.a,e.b),b=Math.max(e.a,e.b),key=a+":"+b;
  if(seen.has(key))throw Error("duplicate edge");seen.add(key);
  return {a,b,buildCost:e.buildCost,travelCost:e.travelCost,index};
 }).sort((a,b)=>a.buildCost-b.buildCost||a.a-b.a||a.b-b.b);
 const parent=Int32Array.from({length:nodeCount},(_,i)=>i),rank=new Uint8Array(nodeCount),adj=Array.from({length:nodeCount},()=>[]),selected=[],used=new Set();
 let components=nodeCount,totalCost=0,shortcuts=0,checks=0,expanded=0,shortcutBudget=false;
 function root(a){while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a]}return a}
 function join(a,b){a=root(a);b=root(b);if(a===b)return false;if(rank[a]<rank[b])[a,b]=[b,a];parent[b]=a;if(rank[a]===rank[b])rank[a]++;components--;return true}
 function add(e,kind,stretch=null){totalCost+=e.buildCost;used.add(e.index);selected.push({...e,kind,stretch});adj[e.a].push([e.b,e.travelCost]);adj[e.b].push([e.a,e.travelCost])}
 for(const e of candidates){if(root(e.a)!==root(e.b)&&e.buildCost<=budget-totalCost){join(e.a,e.b);add(e,"backbone")}}
 function distance(a,b){
  const dist=new Map([[a,0]]),heap=new Heap();heap.push(a,0,0);
  while(heap.a.length){const {id,g}=heap.pop();if(g!==dist.get(id))continue;if(expanded>=maxExpansions)return null;expanded++;if(id===b)return g;
   for(const [v,c] of adj[id]){const n=g+c;if(n<(dist.get(v)??Infinity)){dist.set(v,n);heap.push(v,n,0)}}}
  return Infinity;
 }
 // Cheap-first greedy redundancy, measured on the currently built graph.
 if(components===1&&maxShortcuts>0)for(const e of candidates){
  if(shortcuts>=maxShortcuts)break;
  if(used.has(e.index)||e.buildCost>budget-totalCost)continue;
  if(checks>=maxChecks){shortcutBudget=true;break}checks++;
  const d=distance(e.a,e.b);if(d===null){shortcutBudget=true;break}
  const stretch=d/e.travelCost;if(stretch>=minStretch&&stretch>1){add(e,"shortcut",stretch);shortcuts++}
 }
 return {status:components===1?"connected":"disconnected",components,totalCost,selected,shortcuts,checks,expanded,shortcutBudget};
}
