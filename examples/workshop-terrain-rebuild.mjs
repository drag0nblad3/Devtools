import {TerrainPatchHistory} from "../lib/terrain-patch-history.mjs";
import {ChunkRebuildQueue} from "../lib/chunk-rebuild-queue.mjs";
import {chunkWindowBounds,meshHeightfieldChunk} from "../lib/heightfield-chunk-mesh.mjs";

// Small engine-neutral integration: authoritative terrain, dirty leases,
// detached snapshots and guarded publication. A renderer owns GPU/collider swaps.
export function createTerrainRebuildSession({width=129,height=129,chunkSize=32,heights=null,maxInFlight=4,maxEntries=32,maxStoredChanges=100000,checkpoint=null,baseId=null}={}){
 if(checkpoint!==null){width=checkpoint.width;height=checkpoint.height;chunkSize=checkpoint.chunkSize;if(checkpoint.halo!==1||heights===null)throw Error("restore requires base and halo 1")}
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||width*height>16000000||!Number.isSafeInteger(chunkSize)||chunkSize<1||chunkSize>512||!Number.isSafeInteger(maxInFlight)||maxInFlight<1)throw Error("invalid session dimensions");
 heights=heights??new Int32Array(width*height);
 const columns=Math.ceil((width-1)/chunkSize),rows=Math.ceil((height-1)/chunkSize);
 if(!Number.isSafeInteger(columns*rows)||columns*rows<1||columns*rows>100000||chunkSize>512)throw Error("invalid session dimensions");
 const history=checkpoint===null?new TerrainPatchHistory({width,height,heights,chunkSize,maxEntries,maxStoredChanges,halo:1}):TerrainPatchHistory.restore({baseId,base:heights,checkpoint}),queue=new ChunkRebuildQueue({capacity:columns*rows,maxInFlight:Math.min(maxInFlight,columns*rows)}),meshes=new Map();
 const id=(x,y)=>x+":"+y;
 if(checkpoint!==null){const keys=[];for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)keys.push(id(x,y));if(queue.invalidate(keys,history.revision).status!=="committed")throw Error("restore queue invariant")}
 function schedule(r){if(r.status==="committed"){const next=queue.invalidate(r.chunks.map(c=>id(c.x,c.y)),r.revision);if(next.status!=="committed")throw Error("queue invariant")}return r}
 function edit({expected,stamps,maxCells,maxChanges,maxChecks}){
  const p=history.preview({expected,stamps,maxCells,maxChanges});if(p.status!=="complete")return p;
  return schedule(history.commit({expected,patch:p.patch,maxChecks}));
 }
 function take(limit,rank=null){
  return queue.take(limit,rank).map(job=>{const [x,y]=job.id.split(":").map(Number),bounds=chunkWindowBounds({width,height,chunkSize,x,y}),window=history.readWindow(bounds);
   if(window.status!=="complete")throw Error("window invariant");
   // Global history revision can be newer than a dirty chunk's revision.
   // Unrelated changes cannot affect this chunk's one-vertex halo.
   return {job,input:{worldWidth:width,worldHeight:height,chunkSize,x,y,window}}
  });
 }
 function finish(task,result){
  const mesh=result?.value,success=result?.status==="complete"&&mesh?.status==="complete"&&mesh.chunk?.join(":")===task.job.id;
  const verdict=queue.complete({...task.job,status:success?"complete":"failed"});
  if(verdict.publish)meshes.set(task.job.id,{revision:task.job.revision,mesh});
  return verdict;
 }
 return {edit,checkpoint:options=>history.checkpoint(options),undo:(expected,options)=>schedule(history.undo(expected,options)),redo:(expected,options)=>schedule(history.redo(expected,options)),take,finish,build:task=>({status:"complete",value:meshHeightfieldChunk(task.input)}),mesh:id=>meshes.get(id)??null,stats:()=>({history:history.stats(),queue:queue.stats(),meshes:meshes.size})};
}
