// Chunk-owned cardinal outgoing navigation edges. Samples are authoritative
// integer lattice heights; destinations may cross chunk boundaries.
export function terrainNavigationTile({x,y,chunkSize,sample,maxRise=1,spacing=1,passable=()=>true,revision}){
 if(![x,y,chunkSize,revision].every(Number.isSafeInteger)||chunkSize<1||chunkSize>256||revision<0||!Number.isSafeInteger(x*chunkSize)||!Number.isSafeInteger(y*chunkSize)||typeof sample!=="function"||typeof passable!=="function"||!Number.isFinite(maxRise)||maxRise<0||!Number.isFinite(spacing)||spacing<=0)throw Error("invalid navigation tile");
 const nodes=[],edges=[],ox=x*chunkSize,oy=y*chunkSize;
 for(let j=0;j<chunkSize;j++)for(let i=0;i<chunkSize;i++){
  const a=ox+i,b=oy+j;if(!passable(a,b))continue;const from=sample(a,b);if(!Number.isFinite(from))throw Error("invalid height");nodes.push({point:[a,b],height:from});
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const c=a+dx,d=b+dy;if(!passable(c,d))continue;const to=sample(c,d);if(!Number.isFinite(to))throw Error("invalid height");
   if(Math.abs(to-from)<=maxRise)edges.push({from:[a,b],to:[c,d],cost:Math.hypot(spacing,to-from)});
  }
 }
 return {chunk:[x,y],revision,nodes,edges};
}
// Paths may be kept only when every traversed tile retains its captured
// revision; this is validity, not optimality under unrelated changes.
export function terrainRouteCurrent({dependencies,revisionAt}){
 if(!Array.isArray(dependencies)||dependencies.length>100000||typeof revisionAt!=="function")throw Error("invalid route dependencies");
 return dependencies.every(d=>d&&Array.isArray(d.chunk)&&d.chunk.length===2&&d.chunk.every(Number.isSafeInteger)&&Number.isSafeInteger(d.revision)&&d.revision>=0&&revisionAt(...d.chunk)===d.revision);
}
