import {createGeologyNoise} from "../lib/geology-noise.mjs";
import {ProceduralTerrain} from "../lib/procedural-terrain.mjs";
import {ChunkStream} from "../lib/chunk-stream.mjs";
import {terrainNavigationTile,terrainRouteCurrent} from "../lib/terrain-navigation-tile.mjs";
import {terrainLodErrors,selectTerrainLod} from "../lib/terrain-lod-policy.mjs";
import {reduceHeightfieldMesh} from "../lib/heightfield-lod.mjs";
import {erosionTerrainPatch} from "../lib/terrain-deformation.mjs";
import {RevisionCache} from "../lib/revision-cache.mjs";
// A bounded synthetic moving-observer workload. No renderer, physics or game.
export function runProceduralTerrainStress({frames=160,seed=17,chunkSize=8}={}){
 if(!Number.isSafeInteger(frames)||frames<1||frames>10000||!Number.isSafeInteger(chunkSize)||chunkSize<2||chunkSize>64)throw Error("invalid stress workload");
 const noise=createGeologyNoise({seed,frequency:.035,octaves:3,relief:40});
 const sample=(x,y)=>Math.round(noise.sample(x,y).elevation);
 const baseId=JSON.stringify(["geology-noise-v1",seed,.035,3,40]);
 const options={sample,baseId,chunkSize,cacheWeight:320000,maxOverrides:100000};
 const world=new ProceduralTerrain(options),stream=new ChunkStream({loadRadius:1,keepRadius:2,capacity:25,maxInFlight:4}),nav=new RevisionCache({capacity:20000});
 const resident=new Map(),k=(x,y)=>x+":"+y;
 let loads=0,unloads=0,rebuilds=0,cacheHits=0,peakResident=0,peakCache=0,edits=0,navBuilds=0,triangles=0,fullTriangles=0;
 function rebuild(x,y,cx,cy){
  const result=world.mesh(x,y);cacheHits+=Number(result.hit);rebuilds++;
  const errors=terrainLodErrors(result.mesh,[1,2,4,8]);
  const selected=selectTerrainLod({errors,distance:Math.hypot(x-cx,y-cy)*chunkSize+1,focalPixels:8,maxPixels:4});
  const reduced=reduceHeightfieldMesh(result.mesh,{step:selected.step});triangles+=reduced.faces.length;fullTriangles+=result.mesh.faces.length;
  const id=k(x,y),rev=String(result.revision);let tile=nav.get(id,rev);
  if(!tile.hit){const value=terrainNavigationTile({x,y,chunkSize,sample:(a,b)=>world.heightAt(a,b),maxRise:3,revision:result.revision});nav.put(id,rev,value,Math.max(1,value.edges.length));tile={value};navBuilds++}
  resident.set(id,{x,y,revision:result.revision,mesh:result.mesh,tile:tile.value});
 }
 for(let frame=0;frame<frames;frame++){
  const phase=Math.floor(frame/4)%20,cx=(phase<=10?phase:20-phase)-5,cy=Math.floor(frame/160)-1;
  const update=stream.update([[cx,cy,0]],{maxLoads:4,maxUnloads:8});
  for(const [x,y] of update.unloads){resident.delete(k(x,y));unloads++}
  for(const {cell,token} of update.loads){const [x,y]=cell;if(stream.complete(cell,token,true).status!=="loaded")throw Error("stream lease");rebuild(x,y,cx,cy);loads++}
  if(frame%5===0){
   const x=cx*chunkSize,y=cy*chunkSize,from=world.heightAt(x,y);
   const edit=world.commit({expected:world.revision,patch:[{x,y,from,to:from+3}]});
   if(edit.status!=="committed")throw Error("edit rejected");edits++;
   for(const [a,b] of edit.chunks)if(resident.has(k(a,b)))rebuild(a,b,cx,cy)
  }
  for(const item of resident.values())if(!terrainRouteCurrent({dependencies:[item.tile],revisionAt:(x,y)=>world.chunkRevision(x,y)}))throw Error("stale resident nav");
  peakResident=Math.max(peakResident,resident.size);peakCache=Math.max(peakCache,world.stats().cacheWeight);
 }
 const saved=JSON.parse(JSON.stringify(world.checkpoint())),restored=new ProceduralTerrain(options).restore(saved);
 for(const [x,y,h] of saved.overrides)if(restored.heightAt(x,y)!==h)throw Error("restore mismatch");
 const erosion=erosionTerrainPatch({x:0,y:0,width:chunkSize,height:chunkSize,sample:(x,y)=>restored.heightAt(x,y),talus:1,iterations:3});
 if(erosion.status!=="complete"||erosion.residual!==0)throw Error("erosion conservation");
 return {frames,loads,unloads,rebuilds,cacheHits,peakResident,peakCache,edits,overrides:saved.overrides.length,navBuilds,triangles,fullTriangles,erosionChanges:erosion.patch.length,erosionResidual:erosion.residual};
}
