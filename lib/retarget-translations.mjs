// Retarget local translation offsets from source rest pose to target rest
// pose using an explicit compatible role mapping. Rotation retargeting external.
export function retargetTranslations({tracks,mapping,sourceRest,targetRest}){
 const v=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite),t=x=>typeof x==="string"&&x.length>0;
 if(!Array.isArray(tracks)||tracks.length>10000||!Array.isArray(mapping)||mapping.length>10000||!Array.isArray(sourceRest)||!Array.isArray(targetRest))throw Error("invalid retarget");
 function index(rows){const m=new Map();for(const x of rows){if(!x||!t(x.id)||m.has(x.id)||!v(x.position))throw Error("invalid rest");m.set(x.id,x.position)}return m}
 const a=index(sourceRest),b=index(targetRest),map=new Map(),used=new Set(),out=[],skipped=[];
 for(const m of mapping){if(!m||!a.has(m.source)||!b.has(m.target)||map.has(m.source)||used.has(m.target)||!Number.isFinite(m.scale)||m.scale<=0||typeof m.parentCompatible!=="boolean")throw Error("invalid mapping");map.set(m.source,m);used.add(m.target)}
 const seen=new Set();let keys=0;
 for(const x of tracks){if(!x||!t(x.bone)||seen.has(x.bone)||!Array.isArray(x.keys)||x.keys.length>100000)throw Error("invalid track");seen.add(x.bone);keys+=x.keys.length;if(keys>1000000)throw Error("key budget");let prior=-Infinity;for(const k of x.keys){if(!k||!Number.isFinite(k.time)||k.time<0||k.time<=prior||!v(k.position))throw Error("invalid key");prior=k.time}const m=map.get(x.bone);if(!m||!m.parentCompatible){skipped.push(x.bone);continue}const from=a.get(m.source),to=b.get(m.target);out.push({bone:m.target,keys:x.keys.map(k=>{const position=k.position.map((n,i)=>to[i]+(n-from[i])*m.scale);if(!v(position))throw Error("retarget overflow");return {time:k.time,position}})})}
 return {tracks:out,skipped};
}
