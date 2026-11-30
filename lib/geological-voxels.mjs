// Sample a global integer lattice; chunk boundaries are identical for pure fields.
export function sampleGeologicalVoxels({origin,size,spacing=1,sample,maxSamples=1000000}){
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||!Array.isArray(size)||size.length!==3||!size.every(v=>Number.isSafeInteger(v)&&v>=1&&v<=1000000)||!Number.isFinite(spacing)||spacing<=0||typeof sample!=="function"||!Number.isSafeInteger(maxSamples)||maxSamples<0)throw Error("invalid voxel lattice");
 const n=size.reduce((a,b)=>a*b,1);if(n>maxSamples||n>1000000)return {status:"budget",samples:0};
 const distance=new Float64Array(n),material=new Uint32Array(n),catalog=[null],ids=new Map();let i=0;
 for(let z=0;z<size[2];z++)for(let y=0;y<size[1];y++)for(let x=0;x<size[0];x++){
  const p=[x,y,z].map((v,j)=>(origin[j]+v)*spacing),s=sample(p);
  if(!p.every(Number.isFinite)||!s||!Number.isFinite(s.distance)||s.material!=null&&typeof s.material!=="string")throw Error("invalid voxel sample");
  distance[i]=s.distance;
  if(s.distance<0&&s.material!=null){if(!ids.has(s.material)){ids.set(s.material,catalog.length);catalog.push(s.material)}material[i]=ids.get(s.material)}
  i++;
 }
 return {status:"complete",origin:origin.slice(),size:size.slice(),spacing,distance,material,catalog,samples:n};
}
