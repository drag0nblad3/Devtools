// Independent conservative hillslope relaxation. Finite grid, closed boundary,
// no rainfall, water, sediment chemistry, or terrain generator dependencies.
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const finite=v=>typeof v==="number"&&Number.isFinite(v);
export function thermalErosion({width:w,height:h,elevation,bedrock=null,talus=1,rate=.25,iterations=1,diagonal=false,maxVisits=1000000}){
 if(!int(w,1,1000000)||!int(h,1,1000000)||w*h>1000000||!Array.isArray(elevation)||elevation.length!==w*h||elevation.some(v=>!finite(v)||Math.abs(v)>1e9)||bedrock!==null&&(!Array.isArray(bedrock)||bedrock.length!==w*h||bedrock.some((v,i)=>!finite(v)||Math.abs(v)>1e9||v>elevation[i]))||!finite(talus)||talus<0||talus>1e9||!finite(rate)||rate<0||rate>.5||!int(iterations,0,128)||typeof diagonal!=="boolean"||!int(maxVisits,1,128000000))throw Error("invalid erosion grid");
 const n=w*h;
 if(n*iterations>maxVisits)return {status:"budget",elevation:null,visits:0};
 let current=Float64Array.from(elevation),next=new Float64Array(n),moved=0,changed=0;
 const offsets=diagonal?[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]:[[-1,0],[1,0],[0,-1],[0,1]];
 const sum=a=>a.reduce((s,v)=>s+v,0),before=sum(current);
 for(let t=0;t<iterations;t++){
  next.set(current);let stepMoved=0;
  for(let i=0;i<n;i++){
   const x=i%w,y=Math.floor(i/w);let best=-1,excess=0;
   for(const [dx,dy] of offsets){
    const a=x+dx,b=y+dy;if(a<0||a>=w||b<0||b>=h)continue;
    const j=b*w+a,d=current[i]-current[j]-talus*(dx&&dy?Math.SQRT2:1);
    if(d>0&&(d>excess||d===excess&&j<best)){best=j;excess=d}
   }
   if(best<0)continue;
   const amount=Math.min(rate*excess,bedrock===null?Infinity:Math.max(0,current[i]-bedrock[i]));
   if(!amount)continue;
   next[i]-=amount;next[best]+=amount;stepMoved+=amount;changed++;
  }
  moved+=stepMoved;[current,next]=[next,current];
 }
 const after=sum(current);
 return {status:"complete",width:w,height:h,elevation:Array.from(current),visits:n*iterations,moved,transfers:changed,before,after,residual:before-after}
}
