// Sweep-and-prune broadphase for static or swept 3D AABBs. Touching boxes count.
export function sweepPairs(boxes,{maxPairs=1000000,maxChecks=5000000,axis=0}={}){
 if(!Array.isArray(boxes)||boxes.length>200000||!Number.isSafeInteger(maxPairs)||maxPairs<1||!Number.isSafeInteger(maxChecks)||maxChecks<1||![0,1,2,"auto"].includes(axis))throw Error("invalid broadphase");
 const ids=new Set(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],width=[0,0,0];
 const sorted=boxes.map(b=>{
  if(typeof b.id!=="string"||!b.id||ids.has(b.id)||![b.min,b.max].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||b.min.some((x,k)=>x>b.max[k]))throw Error("invalid box");
  ids.add(b.id);
  if(axis==="auto")for(let k=0;k<3;k++){
   lo[k]=Math.min(lo[k],b.min[k]);hi[k]=Math.max(hi[k],b.max[k]);
   width[k]+=(b.max[k]-b.min[k])/Math.max(1,boxes.length);
  }
  return b
 });
 // Opt-in linear heuristic. Prefer the greatest spread relative to average
 // projected extent; ties retain X/Y/Z order. No claim of optimal axis.
 let chosen=axis;
 if(axis==="auto"){
  chosen=0;let best=-1;
  for(let k=0;k<3;k++){
   const span=hi[k]-lo[k],score=Number.isFinite(span)&&Number.isFinite(width[k])&&span>0?(width[k]>0?span/width[k]:Infinity):0;
   if(score>best){best=score;chosen=k}
  }
 }
 const u=(chosen+1)%3,v=(chosen+2)%3;
 sorted.sort((a,b)=>a.min[chosen]-b.min[chosen]||(a.id<b.id?-1:1));
 const active=[],pairs=[];let checks=0;
 for(const b of sorted){
  let keep=0;
  // Compact in place instead of allocating a new filtered array for every box.
  // Iteration and output ordering on the default X axis remain unchanged.
  for(let i=0;i<active.length;i++){
   const a=active[i];
   if(a.max[chosen]<b.min[chosen])continue;
   active[keep++]=a;
   if(checks>=maxChecks)return {status:"budget",pairs,checks};
   checks++;
   if(a.max[u]>=b.min[u]&&b.max[u]>=a.min[u]&&a.max[v]>=b.min[v]&&b.max[v]>=a.min[v]){
    if(pairs.length>=maxPairs)return {status:"budget",pairs,checks};
    pairs.push(a.id<b.id?[a.id,b.id]:[b.id,a.id]);
   }
  }
  active.length=keep;active.push(b);
 }
 return {status:"complete",pairs,checks};
}
export function sweptBounds(box,delta){
 if(!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite))throw Error("invalid displacement");
 return {...box,min:box.min.map((x,k)=>x+Math.min(0,delta[k])),max:box.max.map((x,k)=>x+Math.max(0,delta[k]))};
}
