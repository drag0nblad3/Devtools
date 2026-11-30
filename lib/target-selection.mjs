// Candidate targeting from explicit positions, relations and visibility.
// No hidden targets, collision tests or implicit line-of-sight claims.
export function selectTargets({origin,candidates,minRange=0,maxRange,relations=[],requireVisible=true,maxTargets=100000}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),t=x=>typeof x==="string"&&x.length>0;
 if(!vec(origin)||!Array.isArray(candidates)||candidates.length>100000||!Number.isFinite(minRange)||minRange<0||!Number.isFinite(maxRange)||maxRange<minRange||!Array.isArray(relations)||!relations.every(t)||typeof requireVisible!=="boolean"||!Number.isSafeInteger(maxTargets)||maxTargets<0)throw Error("invalid targeting");
 const allowed=new Set(relations),ids=new Set(),out=[];
 for(const c of candidates){if(!c||!t(c.id)||ids.has(c.id)||!vec(c.position)||!t(c.relation)||typeof c.visible!=="boolean"||typeof c.alive!=="boolean")throw Error("invalid target candidate");ids.add(c.id);if(!c.alive||requireVisible&&!c.visible||allowed.size&&!allowed.has(c.relation))continue;const d=Math.hypot(...c.position.map((x,i)=>x-origin[i]));if(d>=minRange&&d<=maxRange)out.push({id:c.id,distance:d})}
 return out.sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:1)).slice(0,maxTargets);
}
