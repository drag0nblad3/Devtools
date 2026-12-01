// Intersect allowable body-height intervals from explicit world feet and
// per-leg reach bounds. Select closest feasible height, report conflicts.
export function planBodyHeight({current,legs,minHeight,maxHeight,maxDelta=Infinity}){
 const n=Number.isFinite;
 if(!n(current)||!n(minHeight)||!n(maxHeight)||minHeight>maxHeight||!(n(maxDelta)||maxDelta===Infinity)||maxDelta<0||!Array.isArray(legs)||legs.length>10000)throw Error("invalid body height");
 let low=Math.max(minHeight,current-maxDelta),high=Math.min(maxHeight,current+maxDelta);const ids=new Set(),constraints=[];
 for(const l of legs){if(!l||typeof l.id!=="string"||!l.id||ids.has(l.id)||![l.footY,l.hipOffsetY,l.horizontal,l.maxReach,l.minVertical].every(n)||l.horizontal<0||l.maxReach<=0||l.minVertical<0)throw Error("invalid leg reach");ids.add(l.id);if(l.horizontal>l.maxReach)return {status:"unreachable",leg:l.id,height:current,constraints};
  const vertical=l.maxReach*Math.sqrt(Math.max(0,1-(l.horizontal/l.maxReach)**2)),a=l.footY-l.hipOffsetY+l.minVertical,b=l.footY-l.hipOffsetY+vertical;if(!n(a)||!n(b))throw Error("height overflow");constraints.push({id:l.id,min:a,max:b});low=Math.max(low,a);high=Math.min(high,b)
 }
 return low>high?{status:"conflict",height:current,min:low,max:high,constraints}:{status:"complete",height:Math.max(low,Math.min(high,current)),min:low,max:high,constraints};
}
