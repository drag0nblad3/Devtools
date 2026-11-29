// Sweep-and-prune broadphase for static or swept 3D AABBs. Touching boxes count.
export function sweepPairs(boxes,{maxPairs=1000000,maxChecks=5000000}={}){
 if(!Array.isArray(boxes)||boxes.length>200000||!Number.isSafeInteger(maxPairs)||maxPairs<1||!Number.isSafeInteger(maxChecks)||maxChecks<1)throw Error("invalid broadphase");
 const ids=new Set();
 const sorted=boxes.map(b=>{
  if(typeof b.id!=="string"||!b.id||ids.has(b.id)||![b.min,b.max].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||b.min.some((x,k)=>x>b.max[k]))throw Error("invalid box");
  ids.add(b.id);return b;
 }).sort((a,b)=>a.min[0]-b.min[0]||(a.id<b.id?-1:1));
 let active=[],checks=0;const pairs=[];
 for(const b of sorted){
  active=active.filter(a=>a.max[0]>=b.min[0]);
  for(const a of active){
   if(checks>=maxChecks)return {status:"budget",pairs,checks};
   checks++;
   if(a.max[1]>=b.min[1]&&b.max[1]>=a.min[1]&&a.max[2]>=b.min[2]&&b.max[2]>=a.min[2]){
    if(pairs.length>=maxPairs)return {status:"budget",pairs,checks};
    pairs.push(a.id<b.id?[a.id,b.id]:[b.id,a.id]);
   }
  }
  active.push(b);
 }
 return {status:"complete",pairs,checks};
}
export function sweptBounds(box,delta){
 if(!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite))throw Error("invalid displacement");
 return {...box,min:box.min.map((x,k)=>x+Math.min(0,delta[k])),max:box.max.map((x,k)=>x+Math.max(0,delta[k]))};
}
