import {worldNoise} from "./terrain.mjs";
import {generationSeed} from "./generation-seeds.mjs";
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160;
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
// Named continuous 2D scalar channels; independent seeds, domain warp and
// correlated classification. Query world coordinates; no chunk-local seams.
export class ProceduralFields{
 #channels=new Map();#regions=[];
 constructor(seed,channels,regions=[]){
  if(!Number.isSafeInteger(seed)||!Array.isArray(channels)||!channels.length||channels.length>32||!Array.isArray(regions)||regions.length>256)throw Error("invalid field catalog");
  for(const c of channels){
   if(!id(c?.id)||this.#channels.has(c.id)||!finite(c.frequency)||c.frequency<=0||c.frequency>1000||!integer(c.octaves??1,1,8)||!finite(c.persistence??.5)||(c.persistence??.5)<0||(c.persistence??.5)>1||!finite(c.warp??0)||(c.warp??0)<0||(c.warp??0)>10000)throw Error("invalid channel");
   const seeds=Array.from({length:c.octaves??1},(_,i)=>generationSeed(seed,["field",c.id,"octave",i]));
   this.#channels.set(c.id,{frequency:c.frequency,persistence:c.persistence??.5,warp:c.warp??0,seeds,wx:generationSeed(seed,["field",c.id,"warp-x"]),wz:generationSeed(seed,["field",c.id,"warp-z"])})
  }
  const seen=new Set();
  for(const r of regions){
   if(!id(r?.id)||seen.has(r.id)||!Array.isArray(r.ranges)||r.ranges.length>32||!finite(r.priority??0))throw Error("invalid region");
   const checked=new Set();
   for(const a of r.ranges){if(!this.#channels.has(a?.channel)||checked.has(a.channel)||!finite(a.min??0)||!finite(a.max??1)||(a.min??0)<0||(a.max??1)>1||(a.min??0)>(a.max??1))throw Error("invalid region range");checked.add(a.channel)}
   seen.add(r.id);this.#regions.push({id:r.id,priority:r.priority??0,ranges:r.ranges.map(a=>({channel:a.channel,min:a.min??0,max:a.max??1}))})
  }
  this.#regions.sort((a,b)=>b.priority-a.priority||(a.id<b.id?-1:1))
 }
 sample(x,z){
  if(!finite(x)||!finite(z)||Math.abs(x)>1000000||Math.abs(z)>1000000)throw Error("invalid world coordinate");
  const out={};
  for(const [id,c] of this.#channels){
   let u=x*c.frequency,v=z*c.frequency;
   if(c.warp){const dx=(worldNoise(u*.5,v*.5,c.wx)*2-1)*c.warp,dz=(worldNoise(u*.5,v*.5,c.wz)*2-1)*c.warp;u+=dx;v+=dz}
   let sum=0,total=0,weight=1;
   for(const seed of c.seeds){sum+=worldNoise(u,v,seed)*weight;total+=weight;weight*=c.persistence;u*=2;v*=2}
   Object.defineProperty(out,id,{value:Math.max(0,Math.min(1,sum/total)),enumerable:true,writable:true,configurable:true})
  }
  const region=this.#regions.find(r=>r.ranges.every(a=>out[a.channel]>=a.min&&out[a.channel]<=a.max))?.id??null;
  return {fields:out,region}
 }
 lattice({origin=[0,0],width,height,spacing=1}){
  if(!Array.isArray(origin)||origin.length!==2||!origin.every(finite)||!integer(width,1,1024)||!integer(height,1,1024)||width*height>262144||!finite(spacing)||spacing<=0)throw Error("invalid field lattice");
  // Origin is a world lattice index, not a floating offset: adjoining chunk
  // boundaries are computed by the identical integer expression.
  if(!origin.every(Number.isSafeInteger))throw Error("origin must be integer lattice indices");
  const cells=[];for(let j=0;j<height;j++)for(let i=0;i<width;i++)cells.push(this.sample((origin[0]+i)*spacing,(origin[1]+j)*spacing));
  return {origin:origin.slice(),width,height,spacing,cells}
 }
}
