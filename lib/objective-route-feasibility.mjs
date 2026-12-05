// Portable reference kernel; see docs/advanced-game-systems-stage4.md.
export function findObjectiveRoute({start,goal,edges,capabilities,maxCost=Number.MAX_SAFE_INTEGER,maxChecks=100000}){
 const id=s=>typeof s==="string"&&s.length>0&&s.length<=160,u=n=>Number.isSafeInteger(n)&&n>=0;
 if(!id(start)||!id(goal)||!Array.isArray(edges)||edges.length>100000||!Array.isArray(capabilities)||capabilities.length>10000||!capabilities.every(id)||!u(maxCost)||!u(maxChecks))throw Error("invalid route");
 const caps=new Set(capabilities),adj=new Map(),ids=new Set();
 for(const e of edges){if(!id(e?.id)||ids.has(e.id)||!id(e.from)||!id(e.to)||!u(e.cost)||!Array.isArray(e.requires)||e.requires.length>128||!e.requires.every(id))throw Error("invalid edge");ids.add(e.id);if(!e.requires.every(k=>caps.has(k)))continue;if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(e)}
 for(const a of adj.values())a.sort((x,y)=>x.id<y.id?-1:1);
 const best=new Map([[start,0]]),parent=new Map(),heap=[];let serial=0,checks=0;
 const less=(a,b)=>a.cost<b.cost||a.cost===b.cost&&a.serial<b.serial;
 function push(x){let i=heap.length;heap.push(x);while(i){const p=(i-1)>>1;if(!less(heap[i],heap[p]))break;[heap[i],heap[p]]=[heap[p],heap[i]];i=p}}
 function pop(){const x=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;while(true){let a=i*2+1,b=a+1,j=i;if(a<heap.length&&less(heap[a],heap[j]))j=a;if(b<heap.length&&less(heap[b],heap[j]))j=b;if(j===i)break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}return x}
 push({node:start,cost:0,serial:serial++});
 while(heap.length){const p=pop();if(p.cost!==best.get(p.node))continue;
  if(p.node===goal){const path=[];let n=goal;while(n!==start){const e=parent.get(n);path.push(e.id);n=e.from}return {status:"complete",cost:p.cost,edges:path.reverse(),checks}}
  for(const e of adj.get(p.node)??[]){if(++checks>maxChecks)return {status:"budget",edges:[],checks:maxChecks};if(e.cost>maxCost-p.cost)continue;const cost=p.cost+e.cost;if(cost>=(best.get(e.to)??Infinity))continue;best.set(e.to,cost);parent.set(e.to,e);push({node:e.to,cost,serial:serial++})}
 }
 return {status:"unreachable",edges:[],checks};
}
