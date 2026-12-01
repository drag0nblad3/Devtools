import {voxelSurface} from "./voxel-surface.mjs";
import {dirtyChunks} from "./dirty-chunks.mjs";
const q=Number.isSafeInteger,p=v=>q(v)&&Math.abs(v)<=100000000,m=v=>q(v)&&v>=0&&v<=2147483647,k=(x,y,z)=>[x,y,z].join(":");
// Sparse material overrides over a deterministic global material sampler.
export class VoxelRegion{
 #sample;#id;#size;#cap;#edits=new Map();#rev=0;
 constructor({sample,baseId,chunkSize=16,maxOverrides=1000000}){if(typeof sample!=="function"||typeof baseId!=="string"||!baseId||baseId.length>256||!q(chunkSize)||chunkSize<1||chunkSize>64||!q(maxOverrides)||maxOverrides<0||maxOverrides>10000000)throw Error("invalid voxel region");this.#sample=sample;this.#id=baseId;this.#size=chunkSize;this.#cap=maxOverrides}
 get revision(){return this.#rev}
 #base(x,y,z){if(![x,y,z].every(p))throw Error("invalid coordinate");const v=this.#sample(x,y,z);if(!m(v))throw Error("invalid material");return v}
 material(x,y,z){if(![x,y,z].every(p))throw Error("invalid coordinate");return this.#edits.get(k(x,y,z))??this.#base(x,y,z)}
 mesh(chunk,maxFaces=1000000){if(!Array.isArray(chunk)||chunk.length!==3||!chunk.every(q))throw Error("invalid chunk");return voxelSurface({origin:chunk.map(x=>x*this.#size),size:[this.#size,this.#size,this.#size],sample:(x,y,z)=>this.material(x,y,z),maxFaces})}
 commit({expected,patch,maxChunks=100000}){
  if(!q(expected)||!Array.isArray(patch)||patch.length>1000000)throw Error("invalid voxel patch");
  const result=(status,chunks=[])=>({status,revision:this.#rev,chunks});
  if(expected!==this.#rev)return result("stale");let count=this.#edits.size;const seen=new Set(),net=[];
  for(const a of patch){if(!a||!Array.isArray(a.cell)||a.cell.length!==3||!a.cell.every(p)||!m(a.from)||!m(a.to))throw Error("invalid voxel edit");const id=k(...a.cell),base=this.#base(...a.cell);if(seen.has(id))throw Error("duplicate cell");seen.add(id);if(this.material(...a.cell)!==a.from)return result("conflict");if(a.from!==a.to){count+=Number(a.to!==base)-Number(a.from!==base);net.push({id,base,...a})}}
  if(count>this.#cap)return result("capacity");if(!net.length)return result("unchanged");if(!q(this.#rev+1))throw Error("revision overflow");
  const dirty=dirtyChunks({changes:net.map(a=>[a.cell,a.cell]),chunkSize:this.#size,halo:1,maxChunks});if(dirty.status!=="complete")return result("budget");
  for(const a of net)if(a.to===a.base)this.#edits.delete(a.id);else this.#edits.set(a.id,a.to);
  this.#rev++;return result("committed",dirty.chunks)
 }
 checkpoint(){return {schema:1,baseId:this.#id,chunkSize:this.#size,revision:this.#rev,edits:[...this.#edits].map(([id,value])=>[...id.split(":").map(Number),value]).sort((a,b)=>a[2]-b[2]||a[1]-b[1]||a[0]-b[0])}}
 restore(s){if(this.#rev||!s||s.schema!==1||s.baseId!==this.#id||s.chunkSize!==this.#size||!q(s.revision)||s.revision<0||!Array.isArray(s.edits)||s.edits.length>this.#cap||!s.revision&&s.edits.length)throw Error("invalid voxel save");const next=new Map();for(const a of s.edits){if(!Array.isArray(a)||a.length!==4||!a.slice(0,3).every(p)||!m(a[3]))throw Error("invalid voxel record");const id=k(...a.slice(0,3));if(next.has(id)||this.#base(...a.slice(0,3))===a[3])throw Error("invalid override");next.set(id,a[3])}this.#edits=next;this.#rev=s.revision;return this}
}
