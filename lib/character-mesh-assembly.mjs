// Combine independently authored skinned parts in a shared rest coordinate
// system. Applies positive uniform scale and translation, remaps bone IDs.
// No welding, seam hiding, collision avoidance or automatic anatomical rig.
export function assembleCharacterMesh({parts,bones,maxVertices=200000,maxTriangles=400000}){
 const t=x=>typeof x==="string"&&x.length>0,v=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite),q=x=>Number.isSafeInteger(x)&&x>=0;
 if(!Array.isArray(parts)||parts.length>1000||!Array.isArray(bones)||!bones.length||bones.length>65535||!q(maxVertices)||!q(maxTriangles))throw Error("invalid character assembly");
 const ids=new Set(),jointIds=new Set(),positions=[],indices=[],influences=[],ranges=[];
 for(const b of bones){if(!b||!t(b.id)||jointIds.has(b.id)||!v(b.translation)||b.parent!==null&&!jointIds.has(b.parent))throw Error("invalid parent-first skeleton");jointIds.add(b.id)}
 for(const p of parts){if(!p||!t(p.id)||ids.has(p.id)||!v(p.translation)||!Number.isFinite(p.scale)||p.scale<=0||!Array.isArray(p.positions)||!Array.isArray(p.indices)||!Array.isArray(p.influences)||p.positions.length!==p.influences.length||!p.boneMap||typeof p.boneMap!=="object")throw Error("invalid part");ids.add(p.id);
  if(positions.length+p.positions.length>maxVertices||indices.length+p.indices.length>maxTriangles)return {status:"budget",mesh:null};
  const start=positions.length,faceStart=indices.length;for(let i=0;i<p.positions.length;i++){const x=p.positions[i];if(!v(x))throw Error("invalid position");const point=x.map((n,k)=>n*p.scale+p.translation[k]);if(!v(point))throw Error("position overflow");positions.push(point);const ws=p.influences[i];if(!Array.isArray(ws)||!ws.length||ws.length>4)throw Error("invalid influences");const mapped=new Map();let sum=0;for(const w of ws){if(!w||!t(w.bone)||!Object.hasOwn(p.boneMap,w.bone)||!jointIds.has(p.boneMap[w.bone])||!Number.isFinite(w.weight)||w.weight<0)throw Error("invalid influence");const b=p.boneMap[w.bone];mapped.set(b,(mapped.get(b)??0)+w.weight);sum+=w.weight}if(!Number.isFinite(sum)||sum<=0)throw Error("zero weights");influences.push([...mapped].map(([bone,weight])=>({bone,weight:weight/sum})))}
  for(const f of p.indices){if(!Array.isArray(f)||f.length!==3||new Set(f).size!==3||!f.every(i=>q(i)&&i<p.positions.length))throw Error("invalid triangle");indices.push(f.map(i=>i+start))}
  ranges.push({id:p.id,vertexStart:start,vertexCount:p.positions.length,triangleStart:faceStart,triangleCount:p.indices.length});
 }
 return {status:"complete",mesh:{positions,indices,influences,bones:bones.map(b=>({...b,translation:b.translation.slice()})),ranges}};
}
