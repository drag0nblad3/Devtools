// Finite grid drainage. Strictly descending receivers form a DAG; sinks
// retain flow. No terrain generation, fluid solver, or engine dependencies.
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
export function drainage({width:w,height:h,elevation,rain=null,diagonal=false,streamThreshold=Infinity}){
 if(!int(w,1,1000000)||!int(h,1,1000000)||w*h>1000000||!Array.isArray(elevation)||elevation.length!==w*h||elevation.some(v=>!Number.isFinite(v)||Math.abs(v)>1e9)||rain!==null&&(!Array.isArray(rain)||rain.length!==w*h||rain.some(v=>!Number.isFinite(v)||v<0||v>1e9))||typeof diagonal!=="boolean"||typeof streamThreshold!=="number"||Number.isNaN(streamThreshold)||streamThreshold<0)throw Error("invalid drainage");
 const n=w*h,receiver=new Int32Array(n).fill(-1),incoming=new Uint8Array(n),flow=Float64Array.from(rain??new Array(n).fill(1)),queue=[];
 const offsets=diagonal?[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]:[[-1,0],[1,0],[0,-1],[0,1]];
 for(let i=0;i<n;i++){
  const x=i%w,y=Math.floor(i/w);let best=-1,slope=0;
  for(const [dx,dy] of offsets){
   const a=x+dx,b=y+dy;if(a<0||a>=w||b<0||b>=h)continue;
   const j=b*w+a,drop=(elevation[i]-elevation[j])/(dx&&dy?Math.SQRT2:1);
   if(drop>0&&(drop>slope||drop===slope&&j<best)){best=j;slope=drop}
  }
  receiver[i]=best;if(best>=0)incoming[best]++
 }
 let input=0;for(let i=0;i<n;i++){input+=flow[i];if(!incoming[i])queue.push(i)}
 for(let k=0;k<queue.length;k++){
  const i=queue[k],j=receiver[i];if(j<0)continue;
  flow[j]+=flow[i];if(--incoming[j]===0)queue.push(j)
 }
 if(queue.length!==n)throw Error("drainage invariant");
 const basin=new Int32Array(n),sinks=[],streams=[];let retained=0;
 for(let k=n-1;k>=0;k--){
  const i=queue[k],j=receiver[i];basin[i]=j<0?i:basin[j];
 }
 for(let i=0;i<n;i++){
  if(receiver[i]<0){sinks.push({cell:i,flow:flow[i],boundary:i%w===0||i%w===w-1||i<w||i>=n-w});retained+=flow[i]}
  if(receiver[i]>=0&&flow[i]>=streamThreshold)streams.push({from:i,to:receiver[i],flow:flow[i]})
 }
 return {width:w,height:h,receiver:Array.from(receiver),flow:Array.from(flow),basin:Array.from(basin),sinks,streams,input,retained}
}
