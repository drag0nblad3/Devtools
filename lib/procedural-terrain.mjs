import {meshHeightfieldChunk} from "./heightfield-chunk-mesh.mjs";
import {RevisionCache} from "./revision-cache.mjs";
const q=Number.isSafeInteger, point=x=>q(x)&&Math.abs(x)<=9999000, height=x=>q(x)&&x>=-2147483648&&x<=2147483647;
const key=(x,y)=>x+":"+y;
// Pure caller-provided global base sampler, sparse absolute overrides. No dense world.
export class ProceduralTerrain{
 #sample;#id;#size;#cap;#versionCap;#overrides=new Map();#revision=0;#versions=new Map();#cache;
 constructor({sample,baseId,chunkSize=32,maxOverrides=1000000,maxChangedChunks=1000000,cacheWeight=16*1024*1024}){
  if(typeof sample!=="function"||typeof baseId!=="string"||!baseId||baseId.length>256||!q(chunkSize)||chunkSize<2||chunkSize>256||!q(maxOverrides)||maxOverrides<0||maxOverrides>10000000||!q(maxChangedChunks)||maxChangedChunks<1||maxChangedChunks>10000000)throw Error("invalid procedural terrain");
  this.#sample=sample;this.#id=baseId;this.#size=chunkSize;this.#cap=maxOverrides;this.#versionCap=maxChangedChunks;this.#cache=new RevisionCache({capacity:cacheWeight});
 }
 get revision(){return this.#revision}
 get chunkSize(){return this.#size}
 #base(x,y){if(!point(x)||!point(y))throw Error("terrain coordinate out of range");const h=this.#sample(x,y);if(!height(h))throw Error("invalid base height");return h}
 heightAt(x,y){if(!point(x)||!point(y))throw Error("terrain coordinate out of range");return this.#overrides.get(key(x,y))??this.#base(x,y)}
 #chunk(x,y){if(!q(x)||!q(y)||!point(x*this.#size-1)||!point((x+1)*this.#size+1)||!point(y*this.#size-1)||!point((y+1)*this.#size+1))throw Error("invalid chunk")}
 chunkRevision(x,y){this.#chunk(x,y);return this.#versions.get(key(x,y))??this.#floor}
 stats(){return {revision:this.#revision,overrides:this.#overrides.size,changedChunks:this.#versions.size,cacheEntries:this.#cache.size,cacheWeight:this.#cache.used}}
 commit({expected,patch,maxDirty=100000}){
  if(!q(expected)||!Array.isArray(patch)||patch.length>1000000||!q(maxDirty)||maxDirty<0||maxDirty>1000000)throw Error("invalid terrain edit");
  const result=(status,chunks=[])=>({status,revision:this.#revision,chunks});
  if(expected!==this.#revision)return result("stale");
  const seen=new Set(),dirty=new Map(),net=[];let count=this.#overrides.size;
  for(const p of patch){
   if(!p||!point(p.x)||!point(p.y)||!height(p.from)||!height(p.to))throw Error("invalid vertex edit");
   const k=key(p.x,p.y);if(seen.has(k))throw Error("duplicate vertex edit");seen.add(k);
   const base=this.#base(p.x,p.y),old=this.#overrides.get(k)??base;
   if(old!==p.from)return result("conflict");if(old===p.to)continue;
   count+=Number(p.to!==base)-Number(old!==base);net.push({k,to:p.to,base});
   const s=this.#size;for(let y=Math.floor((p.y-2)/s);y<=Math.floor((p.y+1)/s);y++)for(let x=Math.floor((p.x-2)/s);x<=Math.floor((p.x+1)/s);x++){
    // Ignore only chunks outside the supported coordinate domain.
    if(!point(x*s-1)||!point((x+1)*s+1)||!point(y*s-1)||!point((y+1)*s+1))continue;
    dirty.set(key(x,y),[x,y]);if(dirty.size>maxDirty)return result("budget");
   }
  }
  if(count>this.#cap)return result("capacity");
  let additional=0;for(const k of dirty.keys())if(!this.#versions.has(k))additional++;
  if(this.#versions.size+additional>this.#versionCap)return result("revision_capacity");
  if(!net.length)return result("unchanged");
  if(!q(this.#revision+1))throw Error("revision overflow");
  for(const p of net)if(p.to===p.base)this.#overrides.delete(p.k);else this.#overrides.set(p.k,p.to);
  this.#revision++;for(const k of dirty.keys()){this.#versions.set(k,this.#revision);this.#cache.invalidate(k)}
  return result("committed",[...dirty.values()].sort((a,b)=>a[1]-b[1]||a[0]-b[0]));
 }
 // Cache immutable-by-contract meshes. Callers must not mutate returned data.
 mesh(x,y){
  this.#chunk(x,y);const s=this.#size,k=key(x,y),rev=String(this.chunkRevision(x,y)),hit=this.#cache.get(k,rev);
  if(hit.hit)return {mesh:hit.value,hit:true,revision:Number(rev)};
  const n=s+3,heights=new Int32Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[j*n+i]=this.heightAt(x*s+i-1,y*s+j-1);
  // Reuse finite kernel with a synthetic interior window, then translate
  // integer lattice positions and UVs exactly into global coordinates.
  const mesh=meshHeightfieldChunk({worldWidth:3*s+1,worldHeight:3*s+1,chunkSize:s,x:1,y:1,window:{x:s-1,y:s-1,width:n,height:n,heights}});
  mesh.chunk=[x,y];for(let i=0;i<mesh.vertices.length;i++){const p=mesh.vertices[i];p[0]+=(x-1)*s;p[2]+=(y-1)*s;mesh.uv[i]=[p[0],p[2]]}
  const weight=mesh.vertices.length*64+mesh.faces.length*24;
  this.#cache.put(k,rev,mesh,weight);
  return {mesh,hit:false,revision:Number(rev)};
 }
 checkpoint(){
  const overrides=[...this.#overrides].map(([k,h])=>[...k.split(":").map(Number),h]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  return {schema:1,baseId:this.#id,chunkSize:this.#size,revision:this.#revision,overrides};
 }
 restore(saved){
  if(this.#revision!==0||this.#overrides.size||!saved||saved.schema!==1||saved.baseId!==this.#id||saved.chunkSize!==this.#size||!q(saved.revision)||saved.revision<0||!Array.isArray(saved.overrides)||saved.overrides.length>this.#cap||saved.revision===0&&saved.overrides.length)throw Error("invalid procedural checkpoint");
  const next=new Map();for(const row of saved.overrides){
   if(!Array.isArray(row)||row.length!==3||!point(row[0])||!point(row[1])||!height(row[2]))throw Error("invalid override");
   const k=key(row[0],row[1]);if(next.has(k)||row[2]===this.#base(row[0],row[1]))throw Error("invalid override");next.set(k,row[2])
  }
  // Restore starts a new resource generation; cached base meshes must go.
  if(this.#cache.size)throw Error("restore before generating resources");
  this.#overrides=next;this.#revision=saved.revision;
  // All not-yet-built chunks start at restored revision via the floor.
  this.#versions.clear();
  this.#floor=saved.revision;return this;
 }
 #floor=0;
}
