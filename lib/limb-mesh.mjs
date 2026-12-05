// Closed swept limb mesh along explicit centerline rings. Local frames
// transported by projection; rejects collapsed/near-reversed tangents.
export function buildLimbMesh({rings,segments=12}){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);if(!Number.isFinite(n)||n<1e-9)throw Error("collapsed frame");return mul(a,1/n)};
 if(!Array.isArray(rings)||rings.length<2||rings.length>4096||!Number.isSafeInteger(segments)||segments<3||segments>128||rings.length*segments>200000)throw Error("invalid limb mesh");
 for(const r of rings)if(!r||!vec(r.center)||!Number.isFinite(r.radius)||r.radius<=0||r.radius>1e6)throw Error("invalid ring");
 const positions=[],indices=[],ringCenters=[];let previous=null,normal=null;
 for(let i=0;i<rings.length;i++){
  const r=rings[i],before=i?unit(sub(r.center,rings[i-1].center)):null,after=i+1<rings.length?unit(sub(rings[i+1].center,r.center)):null,tangent=before&&after?unit(add(before,after)):before??after;
  if(previous&&dot(previous,tangent)<-.9)throw Error("reversed tangent");
  if(!normal){const axis=Math.abs(tangent[0])<.8?[1,0,0]:[0,1,0];normal=unit(sub(axis,mul(tangent,dot(axis,tangent))))}else normal=unit(sub(normal,mul(tangent,dot(normal,tangent))));
  const binormal=cross(tangent,normal);previous=tangent;ringCenters.push(r.center.slice());
  for(let j=0;j<segments;j++){const a=2*Math.PI*j/segments,p=add(r.center,mul(add(mul(normal,Math.cos(a)),mul(binormal,Math.sin(a))),r.radius));if(!vec(p))throw Error("vertex overflow");positions.push(p)}
 }
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){const a=i*segments+j,b=i*segments+(j+1)%segments,c=a+segments,d=b+segments;indices.push([a,b,c],[b,d,c])}
 const first=positions.length,last=first+1;positions.push(rings[0].center.slice(),rings.at(-1).center.slice());for(let j=0;j<segments;j++){const k=(j+1)%segments,a=(rings.length-1)*segments;indices.push([first,k,j],[last,a+j,a+k])}
 return {positions,indices,ringCenters};
}
