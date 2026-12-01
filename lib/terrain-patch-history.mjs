import {planTerrainStroke,applyTerrainPatch} from "./terrain-brush.mjs";
import {affectedTerrainChunks} from "./terrain-edit-chunks.mjs";
const q=Number.isSafeInteger;
// One owned grid, sparse undo/redo journal, monotonic revision. All dirty
// chunk planning occurs before mutation. No per-edit full grid clone.
export class TerrainPatchHistory{
 #heights;#width;#height;#chunk;#halo;#revision=0;#undo=[];#redo=[];#stored=0;#maxEntries;#maxChanges;
 constructor({width,height,heights,chunkSize=32,halo=1,maxEntries=100,maxStoredChanges=1000000}){
  if(!q(width)||width<2||!q(height)||height<2||width*height>16000000||!(heights instanceof Int32Array)||heights.length!==width*height||!q(chunkSize)||chunkSize<1||!q(halo)||halo<0||halo>128||!q(maxEntries)||maxEntries<0||maxEntries>10000||!q(maxStoredChanges)||maxStoredChanges<0||maxStoredChanges>10000000)throw Error("invalid terrain history");
  this.#width=width;this.#height=height;this.#heights=heights.slice();this.#chunk=chunkSize;this.#halo=halo;this.#maxEntries=maxEntries;this.#maxChanges=maxStoredChanges;
 }
 get revision(){return this.#revision}
 stats(){return {revision:this.#revision,width:this.#width,height:this.#height,chunkSize:this.#chunk,halo:this.#halo,undo:this.#undo.length,redo:this.#redo.length,storedChanges:this.#stored}}
 readWindow({x,y,width,height,maxSamples=1000000}){
  if(![x,y,width,height,maxSamples].every(q)||x<0||y<0||width<1||height<1||x+width>this.#width||y+height>this.#height||maxSamples<0)throw Error("invalid terrain window");
  if(width*height>maxSamples)return {status:"budget",revision:this.#revision};
  const heights=new Int32Array(width*height);for(let j=0;j<height;j++)heights.set(this.#heights.subarray((y+j)*this.#width+x,(y+j)*this.#width+x+width),j*width);
  return {status:"complete",revision:this.#revision,x,y,width,height,heights};
 }
 preview({expected,stamps,min,max,maxCells,maxChanges}){
  if(!q(expected)||expected<0)throw Error("invalid revision");
  if(expected!==this.#revision)return {status:"stale",revision:this.#revision,patch:[]};
  return {...planTerrainStroke({width:this.#width,height:this.#height,heights:this.#heights,stamps,min,max,maxCells,maxChanges}),revision:this.#revision};
 }
 #dirty(patch,maxChecks){return affectedTerrainChunks({width:this.#width,height:this.#height,chunkSize:this.#chunk,halo:this.#halo,patch,maxChecks})}
 #result(status,extra={}){return {status,revision:this.#revision,chunks:[],...extra}}
 commit({expected,patch,maxChecks=1000000}){
  if(!q(expected)||expected<0||!Array.isArray(patch)||patch.length>1000000)throw Error("invalid terrain commit");
  if(expected!==this.#revision)return this.#result("stale");
  const valid=this.#dirty(patch,maxChecks);if(valid.status!=="complete")return this.#result("budget");
  const v=x=>q(x)&&x>=-2147483648&&x<=2147483647;
  for(const p of patch){if(!v(p.from)||!v(p.to))throw Error("invalid height");if(this.#heights[p.index]!==p.from)return this.#result("conflict",{index:p.index})}
  const net=patch.filter(p=>p.from!==p.to).map(({index,from,to})=>({index,from,to}));
  if(!net.length)return this.#result("unchanged");
  if(this.#maxEntries&&net.length>this.#maxChanges)return this.#result("history_budget");
  if(!q(this.#revision+1))throw Error("revision overflow");
  const applied=applyTerrainPatch({heights:this.#heights,patch:net});if(applied.status!=="committed")return this.#result(applied.status);
  for(const row of this.#redo)this.#stored-=row.patch.length;this.#redo=[];
  if(this.#maxEntries){
   // Evict old entries only after a successful commit.
   let evicted=0;while(this.#undo.length&&(this.#undo.length>=this.#maxEntries||this.#stored+net.length>this.#maxChanges)){this.#stored-=this.#undo[evicted++].patch.length;if(evicted===this.#undo.length)break;if(this.#undo.length-evicted<this.#maxEntries&&this.#stored+net.length<=this.#maxChanges)break}
   if(evicted)this.#undo.splice(0,evicted);this.#undo.push({patch:net});this.#stored+=net.length;
  }
  this.#revision++;return this.#result("committed",{chunks:valid.chunks,changed:net.length});
 }
 #travel(expected,reverse,maxChecks){
  if(!q(expected)||expected<0)throw Error("invalid revision");
  if(expected!==this.#revision)return this.#result("stale");
  const source=reverse?this.#undo:this.#redo,target=reverse?this.#redo:this.#undo,row=source.at(-1);
  if(!row)return this.#result("empty");
  const dirty=this.#dirty(row.patch,maxChecks);if(dirty.status!=="complete")return this.#result("budget");
  if(!q(this.#revision+1))throw Error("revision overflow");
  const r=applyTerrainPatch({heights:this.#heights,patch:row.patch,reverse});if(r.status!=="committed")return this.#result(r.status);
  source.pop();target.push(row);this.#revision++;return this.#result("committed",{chunks:dirty.chunks,changed:row.patch.length});
 }
 undo(expected,{maxChecks=1000000}={}){return this.#travel(expected,true,maxChecks)}
 redo(expected,{maxChecks=1000000}={}){return this.#travel(expected,false,maxChecks)}
}
