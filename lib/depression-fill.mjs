// Priority-flood from explicit outlet cells (or perimeter by default).
// Filled elevation and a directed escape forest are separate outputs;
// equal-elevation paths have an explicit receiver, not a guessed slope.
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
export function fillDepressions({width:w,height:h,elevation,outlets=null,diagonal=false,maxVisits=1000000}){
 if(!int(w,1,1000000)||!int(h,1,1000000)||w*h>1000000||!Array.isArray(elevation)||elevation.length!==w*h||elevation.some(v=>!Number.isFinite(v)||Math.abs(v)>1e9)||typeof diagonal!=="boolean"||!int(maxVisits,1,1000000))throw Error("invalid depression grid");
 const n=w*h;
 const roots=outlets===null?Array.from({length:n},(_,i)=>i).filter(i=>i%w===0||i%w===w-1||i<w||i>=n-w):outlets;
 if(!Array.isArray(roots)||!roots.length||roots.length>n||roots.some(i=>!int(i,0,n-1))||new Set(roots).size!==roots.length)throw Error("invalid outlets");
 if(n>maxVisits)return {status:"budget",visited:0};
 const fill=Float64Array.from(elevation),receiver=new Int32Array(n).fill(-1),seen=new Uint8Array(n),heap=[],order=[];
 const before=(a,b)=>fill[a]<fill[b]||fill[a]===fill[b]&&a<b;
 function push(i){let k=heap.length;heap.push(i);while(k){const p=(k-1)>>1;if(!before(heap[k],heap[p]))break;[heap[k],heap[p]]=[heap[p],heap[k]];k=p}}
 function pop(){const i=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;while(k*2+1<heap.length){let c=k*2+1;if(c+1<heap.length&&before(heap[c+1],heap[c]))c++;if(!before(heap[c],heap[k]))break;[heap[c],heap[k]]=[heap[k],heap[c]];k=c}}return i}
 for(const i of roots){seen[i]=1;push(i)}
 const offsets=diagonal?[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]:[[-1,0],[1,0],[0,-1],[0,1]];
 let raised=0,volume=0;
 while(heap.length){
  const i=pop(),x=i%w,y=Math.floor(i/w);order.push(i);
  for(const [dx,dy] of offsets){
   const a=x+dx,b=y+dy;if(a<0||a>=w||b<0||b>=h)continue;
   const j=b*w+a;if(seen[j])continue;seen[j]=1;
   fill[j]=Math.max(elevation[j],fill[i]);receiver[j]=i;
   if(fill[j]>elevation[j]){raised++;volume+=fill[j]-elevation[j]}
   push(j)
  }
 }
 // Every non-outlet receiver was popped earlier, so even flat routes are
 // acyclic. This forest is a minimax escape route, not steepest descent.
 return {status:"complete",width:w,height:h,elevation:Array.from(fill),receiver:Array.from(receiver),order,raised,volume,visited:order.length}
}
