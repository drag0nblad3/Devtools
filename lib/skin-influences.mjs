// Deterministic nearest-bone segment weights, explicit local bone list.
// Geometry is in rest space. This is not heat diffusion or collision-aware skinning.
export function computeSkinInfluences({vertices,bones,maxInfluences=4,maxChecks=2000000,epsilon=.0001}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(vertices)||vertices.length>200000||!vertices.every(vec)||!Array.isArray(bones)||!bones.length||bones.length>10000||!Number.isSafeInteger(maxInfluences)||maxInfluences<1||maxInfluences>8||!Number.isSafeInteger(maxChecks)||maxChecks<0||!Number.isFinite(epsilon)||epsilon<=0)throw Error("invalid skinning");
 const ids=new Set(),rows=[];for(const b of bones){if(!b||!t(b.id)||ids.has(b.id)||!vec(b.start)||!vec(b.end))throw Error("invalid bone");ids.add(b.id);const d=b.end.map((x,i)=>x-b.start[i]),len=d.reduce((s,x)=>s+x*x,0);if(!Number.isFinite(len)||len<=0)throw Error("collapsed bone");rows.push({...b,d,len})}
 if(vertices.length*bones.length>maxChecks)return {status:"budget",influences:[],checks:0};
 const influences=vertices.map(v=>{const best=[];for(const b of rows){const delta=v.map((x,i)=>x-b.start[i]),u=Math.max(0,Math.min(1,delta.reduce((s,x,i)=>s+x*b.d[i],0)/b.len)),distance=delta.reduce((s,x,i)=>s+(x-u*b.d[i])**2,0);if(!Number.isFinite(distance))throw Error("distance overflow");best.push({bone:b.id,distance})}best.sort((a,b)=>a.distance-b.distance||(a.bone<b.bone?-1:1));const nearest=best.slice(0,maxInfluences),min=Math.max(epsilon,nearest[0].distance),weights=nearest.map(x=>min/Math.max(epsilon,x.distance)),sum=weights.reduce((s,x)=>s+x,0);return nearest.map((x,i)=>({bone:x.bone,weight:weights[i]/sum}))});
 return {status:"complete",influences,checks:vertices.length*bones.length};
}
