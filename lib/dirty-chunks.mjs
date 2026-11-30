// Convert changed integer-cell AABBs to canonical dirty chunk keys, with halo.
// All ranges are inclusive; budget failure publishes no partial invalidation.
export function dirtyChunks({changes,chunkSize,halo=0,maxChunks=100000}){
 if(!Array.isArray(changes)||changes.length>100000||!Number.isSafeInteger(chunkSize)||chunkSize<1||!Number.isSafeInteger(halo)||halo<0||!Number.isSafeInteger(maxChunks)||maxChunks<0||maxChunks>1000000)throw Error("invalid dirty chunks");
 const keys=new Map();
 for(const a of changes){
  if(!Array.isArray(a)||a.length!==2||a.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isSafeInteger(v)||Math.abs(v)>1e12))||a[0].some((v,i)=>v>a[1][i])||halo>1e12)throw Error("invalid changed bounds");
  const lo=a[0].map(v=>Math.floor((v-halo)/chunkSize)),hi=a[1].map(v=>Math.floor((v+halo)/chunkSize));
  if(lo.reduce((s,v,i)=>s*(hi[i]-v+1),1)>maxChunks)return {status:"budget",chunks:[]};
  for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){const p=[x,y,z];keys.set(p.join(":"),p);if(keys.size>maxChunks)return {status:"budget",chunks:[]}}
 }
 return {status:"complete",chunks:[...keys.values()].sort((a,b)=>a[2]-b[2]||a[1]-b[1]||a[0]-b[0])};
}
