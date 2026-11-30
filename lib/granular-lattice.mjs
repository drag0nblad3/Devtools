import {sealCheckpoint,openCheckpoint} from "./checkpoint.mjs";
import {Random} from "./simulation.mjs";
const integer=n=>Number.isSafeInteger(n)&&n>0;
// Discrete gravity-driven cell transport; not a force/contact or soil stress solver.
export class GranularLattice {
 #shape; #cells; #rng; #tick=0; #count=0;
 constructor(width,height,{depth=1,seed=1}={}){
  if(![width,height,depth].every(integer)||width*height*depth>2000000||!Number.isSafeInteger(seed))throw Error("invalid lattice");
  this.#shape=[width,height,depth];this.#cells=new Uint16Array(width*height*depth);this.#rng=new Random(seed);
 }
 #index(x,y,z){const [w,h,d]=this.#shape;if(![x,y,z].every(Number.isSafeInteger)||x<0||y<0||z<0||x>=w||y>=h||z>=d)return -1;return x+w*(y+h*z)}
 sample(x,y,z=0){const i=this.#index(x,y,z);return i<0?null:this.#cells[i]}
 // 0 empty, 65535 immovable wall, other values caller-defined mobile material.
 place(x,y,z,material){
  const i=this.#index(x,y,z);
  if(i<0||!Number.isInteger(material)||material<1||material>65535||this.#cells[i]!==0)return false;
  this.#cells[i]=material;if(material!==65535)this.#count++;return true
 }
 excavate(x,y,z=0){const i=this.#index(x,y,z);if(i<0||this.#cells[i]===0||this.#cells[i]===65535)return null;const m=this.#cells[i];this.#cells[i]=0;this.#count--;return m}
 get count(){return this.#count}
 get tick(){return this.#tick}
 snapshot(){return this.#cells.slice()}
 checkpoint(){return sealCheckpoint("granular-lattice",1,{shape:this.#shape,tick:this.#tick,rng:this.#rng.state,cells:[...this.#cells]})}
 static restore(packet){
  const s=openCheckpoint(packet,"granular-lattice",1);
  if(!Array.isArray(s.shape)||s.shape.length!==3||!s.shape.every(integer)||!Number.isSafeInteger(s.tick)||s.tick<0||!Number.isSafeInteger(s.rng)||s.rng<0||s.rng>4294967295||!Array.isArray(s.cells))throw Error("invalid lattice checkpoint");
  const [w,h,d]=s.shape,g=new GranularLattice(w,h,{depth:d,seed:s.rng});
  if(s.cells.length!==g.#cells.length||s.cells.some(v=>!Number.isInteger(v)||v<0||v>65535))throw Error("invalid material cells");
  g.#cells.set(s.cells);g.#tick=s.tick;g.#count=s.cells.filter(v=>v>0&&v<65535).length;return g
 }
 // A full sweep uses a lowest-layer-first order so each mobile grain moves at most once.
 // Gravity is negative y. Side order varies reproducibly, avoiding a constant directional bias.
 step({slide=true,materials=[]}={}){
  if(typeof slide!=="boolean"||!Array.isArray(materials)||materials.length>65534)throw Error("invalid granular materials");
  const properties=new Map();
  for(const p of materials){
   if(!p||!Number.isInteger(p.id)||p.id<1||p.id>=65535||properties.has(p.id)||![p.slideChance??1,p.fallChance??1].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error("invalid material properties");
   properties.set(p.id,{slide:p.slideChance??1,fall:p.fallChance??1});
  }
  const [w,h,d]=this.#shape;let moved=0,slid=0;
  for(let y=1;y<h;y++){
   const flipX=this.#rng.int(2),flipZ=this.#rng.int(2);
   for(let iz=0;iz<d;iz++)for(let ix=0;ix<w;ix++){
    const x=flipX?w-1-ix:ix,z=flipZ?d-1-iz:iz,i=this.#index(x,y,z),m=this.#cells[i];
    if(m===0||m===65535)continue;
    const p=properties.get(m);
    let dest=this.#index(x,y-1,z);
    if(this.#cells[dest]!==0){
     if(!slide||p&&p.slide===0||p&&p.slide<1&&this.#rng.next()>=p.slide)continue;
     const dirs=d>1?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,0],[-1,0]],start=this.#rng.int(dirs.length);
     dest=-1;
     for(let k=0;k<dirs.length;k++){
      const [dx,dz]=dirs[(start+k)%dirs.length],side=this.#index(x+dx,y,z+dz),down=this.#index(x+dx,y-1,z+dz);
      // Require an open adjacent side, so grains cannot cut through a sealed corner.
      if(side>=0&&down>=0&&this.#cells[side]===0&&this.#cells[down]===0){dest=down;break}
     }
     if(dest<0)continue;slid++;
    }else if(p&&(p.fall===0||p.fall<1&&this.#rng.next()>=p.fall))continue;
    this.#cells[dest]=m;this.#cells[i]=0;moved++;
   }
  }
  this.#tick++;return {moved,slid,count:this.#count,tick:this.#tick}
 }
}
