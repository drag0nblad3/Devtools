// Retarget local quaternion rotation deltas relative to rest. Optional
// per-role local basis conjugation maps source delta axes to target axes.
export function retargetRotations({tracks,mapping,sourceRest,targetRest}){
 const t=x=>typeof x==="string"&&x.length>0;
 const norm=q=>{if(!Array.isArray(q)||q.length!==4||!q.every(Number.isFinite))throw Error("invalid quaternion");const n=Math.hypot(...q);if(!Number.isFinite(n)||n<1e-12)throw Error("zero quaternion");return q.map(x=>x/n)};
 const inv=q=>[-q[0],-q[1],-q[2],q[3]],mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 if(!Array.isArray(tracks)||tracks.length>10000||!Array.isArray(mapping)||mapping.length>10000||!Array.isArray(sourceRest)||!Array.isArray(targetRest)||sourceRest.length>10000||targetRest.length>10000)throw Error("invalid retarget");
 function index(rows){const m=new Map();for(const r of rows){if(!r||!t(r.id)||m.has(r.id))throw Error("invalid rest");m.set(r.id,norm(r.rotation))}return m}
 const a=index(sourceRest),b=index(targetRest),map=new Map(),used=new Set(),seen=new Set(),out=[],skipped=[];let total=0;
 for(const m of mapping){if(!m||!a.has(m.source)||!b.has(m.target)||map.has(m.source)||used.has(m.target)||typeof m.parentCompatible!=="boolean")throw Error("invalid mapping");map.set(m.source,{...m,basis:norm(m.basis??[0,0,0,1])});used.add(m.target)}
 for(const track of tracks){if(!track||!t(track.bone)||seen.has(track.bone)||!Array.isArray(track.keys)||track.keys.length>100000)throw Error("invalid track");seen.add(track.bone);total+=track.keys.length;if(total>1000000)throw Error("key budget");let time=-Infinity,previous=null;const m=map.get(track.bone),keys=[];
  for(const k of track.keys){if(!k||!Number.isFinite(k.time)||k.time<0||k.time<=time)throw Error("invalid key time");time=k.time;const rotation=norm(k.rotation);if(!m||!m.parentCompatible)continue;const delta=mul(inv(a.get(m.source)),rotation),mapped=mul(mul(m.basis,delta),inv(m.basis));let result=norm(mul(b.get(m.target),mapped));if(previous&&previous.reduce((s,x,i)=>s+x*result[i],0)<0)result=result.map(x=>-x);result=result.map(x=>x===0?0:x);previous=result;keys.push({time,rotation:result})}
  if(!m||!m.parentCompatible)skipped.push(track.bone);else out.push({bone:m.target,keys})
 }
 return {tracks:out,skipped};
}
