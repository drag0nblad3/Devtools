// Convert sparse authoritative heightfield changes into affected mesh
// chunk IDs. Vertex edits touch adjacent cells, with optional cell halo.
export function affectedTerrainChunks({width,height,chunkSize,patch,halo=0,maxChecks=1000000}){
 const q=Number.isSafeInteger;
 if(!q(width)||width<2||!q(height)||height<2||!q(width*height)||!q(chunkSize)||chunkSize<1||!Array.isArray(patch)||patch.length>1000000||!q(halo)||halo<0||halo>128||!q(maxChecks)||maxChecks<0)throw Error("invalid dirty chunks");
 const seen=new Set(),chunks=new Map();let checks=0;
 for(const p of patch){if(!p||!q(p.index)||p.index<0||p.index>=width*height||seen.has(p.index)||!q(p.from)||!q(p.to))throw Error("invalid patch");seen.add(p.index);if(p.from===p.to)continue;const x=p.index%width,y=Math.floor(p.index/width);
  const x0=Math.floor(Math.max(0,x-1-halo)/chunkSize),x1=Math.floor(Math.min(width-2,x+halo)/chunkSize),y0=Math.floor(Math.max(0,y-1-halo)/chunkSize),y1=Math.floor(Math.min(height-2,y+halo)/chunkSize);
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){if(checks>=maxChecks)return {status:"budget",chunks:[],checks};checks++;chunks.set(i+":"+j,{x:i,y:j})}
 }
 return {status:"complete",chunks:[...chunks.values()].sort((a,b)=>a.y-b.y||a.x-b.x),checks};
}
