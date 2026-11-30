import {Heap} from './pathfinding.mjs';

// Deterministic weighted multi-source territory assignment with hard barriers.
export function assignTerritories({width,height,costs,seeds,diagonal=false,maxExpansions=2000000}){
 const n=width*height;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isSafeInteger(n)||n>2000000||costs?.length!==n||!Array.isArray(seeds)||!seeds.length||seeds.length>n||typeof diagonal!=="boolean"||!Number.isSafeInteger(maxExpansions)||maxExpansions<0)throw Error("invalid territory settings");
 for(let i=0;i<n;i++)if(!Number.isFinite(costs[i])||costs[i]<0||costs[i]>1e12)throw Error("invalid land cost");
 const at=new Set(),ids=new Set(),labels=new Int32Array(n).fill(-1),distance=new Float64Array(n).fill(Infinity),heap=new Heap(),done=new Uint8Array(n);
 for(const s of seeds){
  if(!s||!Number.isInteger(s.cell)||s.cell<0||s.cell>=n||!costs[s.cell]||at.has(s.cell)||!Number.isInteger(s.id)||s.id<0||s.id>2147483647||ids.has(s.id)||!Number.isFinite(s.bias??0)||Math.abs(s.bias??0)>1e12)throw Error("invalid territory seed");
  at.add(s.cell);ids.add(s.id);
 }
 // Tie order is stable; lower numeric owner wins equal-distance unsettled cells.
 // A strictly positive edge weight makes all equal-cost predecessors settle first.
 for(const s of [...seeds].sort((a,b)=>a.id-b.id)){
  labels[s.cell]=s.id;distance[s.cell]=s.bias??0;heap.push(s.cell,distance[s.cell],0);
 }
 let expanded=0,stop=false;
 const steps=diagonal?[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1]];
 while(heap.a.length){
  const {id,g}=heap.pop();if(done[id]||g!==distance[id])continue;
  if(expanded>=maxExpansions){stop=true;break}
  done[id]=1;expanded++;
  const x=id%width,y=Math.floor(id/width),owner=labels[id];
  for(const [dx,dy] of steps){
   const a=x+dx,b=y+dy;if(a<0||a>=width||b<0||b>=height)continue;
   const j=b*width+a;if(!costs[j]||done[j])continue;
   if(dx&&dy&&(!costs[y*width+a]||!costs[b*width+x]))continue;
   const next=g+(costs[id]/2+costs[j]/2)*(dx&&dy?Math.SQRT2:1);
   if(!(next>g))throw Error("territory cost precision exhausted");
   if(next<distance[j]||next===distance[j]&&owner<labels[j]){distance[j]=next;labels[j]=owner;heap.push(j,next,0)}
  }
 }
 const counts=new Map([...ids].sort((a,b)=>a-b).map(id=>[id,0]));let unassigned=0;
 for(let i=0;i<n;i++){if(!done[i]){labels[i]=-1;distance[i]=Infinity;if(costs[i])unassigned++}else counts.set(labels[i],counts.get(labels[i])+1)}
 return {status:stop?"budget":"complete",labels,distance,counts:[...counts].map(([id,cells])=>({id,cells})),unassigned,expanded};
}
