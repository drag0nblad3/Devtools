// Split disconnected or explicitly rift-separated regions into independently
// addressable plate IDs. Four-neighbor connectivity; no automatic velocity law.
export function fragmentPlates({width,height,owner,plates,rift=null,wrapX=false,minCells=1,maxNewPlates=256}){
 const n=width*height;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||n>1000000||owner?.length!==n||!Array.isArray(plates)||!plates.length||plates.length>10000||rift!==null&&rift.length!==n||typeof wrapX!=="boolean"||!Number.isSafeInteger(minCells)||minCells<1||!Number.isSafeInteger(maxNewPlates)||maxNewPlates<0)throw Error("invalid fragmentation settings");
 const table=new Map();let next=0;
 for(const p of plates){if(!p||!Number.isInteger(p.id)||p.id<0||p.id>2147483647||table.has(p.id))throw Error("invalid plate");table.set(p.id,p);next=Math.max(next,p.id+1)}
 for(let i=0;i<n;i++)if(!table.has(owner[i])||rift!==null&&![0,1].includes(rift[i]))throw Error("invalid plate raster");
 const visited=new Uint8Array(n),groups=new Map(),q=new Int32Array(n);
 for(let i=0;i<n;i++){
  if(visited[i]||rift?.[i])continue;
  const id=owner[i],cells=[];let head=0,tail=1;q[0]=i;visited[i]=1;
  function visit(j){if(!visited[j]&&!rift?.[j]&&owner[j]===id){visited[j]=1;q[tail++]=j}}
  while(head<tail){const k=q[head++],x=k%width,y=Math.floor(k/width);cells.push(k);if(x>0||wrapX)visit(y*width+(x+width-1)%width);if(x+1<width||wrapX)visit(y*width+(x+1)%width);if(y>0)visit(k-width);if(y+1<height)visit(k+width)}
  if(!groups.has(id))groups.set(id,[]);groups.get(id).push(cells);
 }
 const out=Int32Array.from(owner),result=plates.map(p=>({...p})),fragments=[];let skipped=0;
 for(const [id,parts] of [...groups].sort((a,b)=>a[0]-b[0])){
  parts.sort((a,b)=>b.length-a.length||a[0]-b[0]);
  for(const cells of parts.slice(1)){
   if(cells.length<minCells||fragments.length>=maxNewPlates||next>2147483647){skipped++;continue}
   const newId=next++;for(const k of cells)out[k]=newId;
   result.push({...table.get(id),id:newId});fragments.push({parent:id,id:newId,cells:cells.length,firstCell:cells[0]});
  }
 }
 return {status:skipped?"partial":"complete",owner:out,plates:result,fragments,skipped};
}
