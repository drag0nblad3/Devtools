import {texture,noise} from "./texture.mjs";
import {generationSeed,generationStream} from "./generation-seeds.mjs";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(x);
const num=(x,a,b)=>typeof x==="number"&&Number.isFinite(x)&&x>=a&&x<=b;
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const rgb=x=>Array.isArray(x)&&x.length===3&&x.every(v=>int(v,0,255));
const clip=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t,byte=v=>Math.round(clip(v)*255);
// Shared palette anchors with independent, named variant streams. Wear is a
// material overlay, not damage, displacement or structural simulation.
export function generateMaterialFamily({seed=1,palette,materials,size=64,maxPixels=4000000}){
 if(!palette||Object.getPrototypeOf(palette)!==Object.prototype||!Object.keys(palette).length||Object.keys(palette).length>64||Object.entries(palette).some(([k,v])=>!id(k)||!rgb(v))||!Array.isArray(materials)||!materials.length||materials.length>64||!int(size,16,1024)||(size&(size-1))!==0||!int(maxPixels,1,16000000))throw Error("invalid material family");
 const seen=new Set();let pixels=0;
 for(const m of materials){
  if(!id(m?.id)||seen.has(m.id)||!Object.hasOwn(palette,m.color)||!["stone","wood","metal","scales","soil","fabric"].includes(m.kind)||!int(m.variants??1,1,16)||!num(m.variation??0,0,.5)||!num(m.strength??.05,0,30))throw Error("invalid material definition");
  seen.add(m.id);pixels+=(m.variants??1)*size*size;
  if(m.wear!==undefined){const w=m.wear;if(!w||!Object.hasOwn(palette,w.color)||!num(w.coverage,0,1)||!int(w.frequency??8,1,128)||!num(w.softness??.1,0,1)||!num(w.roughness??.8,0,1)||!num(w.metallic??0,0,1))throw Error("invalid wear definition")}
 }
 if(pixels>maxPixels)return {status:"budget",materials:null,pixels};
 const outputs=[];
 for(const m of [...materials].sort((a,b)=>a.id<b.id?-1:1))for(let i=0;i<(m.variants??1);i++){
  const rng=generationStream(seed,"material",m.id,i,"color"),variation=m.variation??0,factor=1+(rng.next()*2-1)*variation;
  const base=palette[m.color].map(x=>Math.round(Math.max(0,Math.min(255,x*factor))));
  const textureSeed=generationSeed(seed,["material",m.id,i,"texture"]),t=texture({kind:m.kind,size,seed:textureSeed,base,strength:m.strength??.05});
  const wearMask=new Uint8Array(size*size*3);let coverage=0;
  if(m.wear){
   const w=m.wear,p=w.frequency??8,softness=w.softness??.1,wearSeed=generationSeed(seed,["material",m.id,i,"wear"]);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const n=noise(x/size*p,y/size*p,p,wearSeed),threshold=1-w.coverage;
    const amount=w.coverage===0?0:w.coverage===1?1:softness===0?Number(n>=threshold):clip((n-threshold)/softness+.5),j=(y*size+x)*3;
    coverage+=amount;
    for(let k=0;k<3;k++){wearMask[j+k]=byte(amount);t.maps.albedo[j+k]=Math.round(mix(t.maps.albedo[j+k],palette[w.color][k],amount))}
    t.maps.orm[j+1]=Math.round(mix(t.maps.orm[j+1],byte(w.roughness??.8),amount));
    t.maps.orm[j+2]=Math.round(mix(t.maps.orm[j+2],byte(w.metallic??0),amount))
   }
  }
  outputs.push({id:m.id+"-"+i,material:m.id,variant:i,kind:m.kind,base,seed:textureSeed,width:size,height:size,coverage:coverage/(size*size),maps:{...t.maps,wear:wearMask}})
 }
 return {status:"complete",materials:outputs,pixels}
}
