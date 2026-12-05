// See docs/advanced-game-systems-stage5.md.
export function planContactSamples({limb,origin,anchors,reach,minNormalY=-1,maxChecks=10000}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9);
 if(typeof limb!=="string"||!limb||!vec(origin)||!Array.isArray(anchors)||anchors.length>100000||!Number.isFinite(reach)||reach<0||!Number.isFinite(minNormalY)||minNormalY< -1||minNormalY>1||!Number.isSafeInteger(maxChecks)||maxChecks<0)throw Error("invalid contact query");
 const ids=new Set();for(const a of anchors){if(typeof a?.id!=="string"||!a.id||ids.has(a.id)||!vec(a.position)||!vec(a.normal)||Math.abs(Math.hypot(...a.normal)-1)>1e-6||typeof a.enabled!=="boolean")throw Error("invalid anchor");ids.add(a.id)}
 if(anchors.length>maxChecks)return {status:"budget",options:[],checks:maxChecks};
 const options=[];for(const a of anchors){const cost=Math.hypot(...a.position.map((v,i)=>v-origin[i]));if(a.enabled&&a.normal[1]>=minNormalY&&cost<=reach)options.push({limb,anchor:a.id,cost})}
 options.sort((a,b)=>a.cost-b.cost||(a.anchor<b.anchor?-1:1));
 return {status:"complete",options,checks:anchors.length};
}
