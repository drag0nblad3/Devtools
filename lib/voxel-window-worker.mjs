import {voxelSurface} from "./voxel-surface.mjs";
// Detached one-cell ghost halo. Pure worker input, no global sampler or I/O.
export default function buildVoxelWindow({origin,size,materials,maxFaces=1000000}){
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||!Array.isArray(size)||size.length!==3||!size.every(v=>Number.isSafeInteger(v)&&v>=1&&v<=64)||!(materials instanceof Int32Array)||materials.length!==size.reduce((n,v)=>n*(v+2),1)||materials.some(v=>v<0))throw Error("invalid voxel window");
 const [w,h]=size.map(v=>v+2),sample=(x,y,z)=>materials[((z-origin[2]+1)*h+y-origin[1]+1)*w+x-origin[0]+1];
 return voxelSurface({origin,size,sample,maxFaces});
}
export function captureVoxelWindow({origin,size,sample}){
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isSafeInteger)||!Array.isArray(size)||size.length!==3||!size.every(v=>Number.isSafeInteger(v)&&v>=1&&v<=64)||typeof sample!=="function")throw Error("invalid capture");
 const materials=new Int32Array(size.reduce((n,v)=>n*(v+2),1));let i=0;
 for(let z=-1;z<=size[2];z++)for(let y=-1;y<=size[1];y++)for(let x=-1;x<=size[0];x++){const v=sample(origin[0]+x,origin[1]+y,origin[2]+z);if(!Number.isSafeInteger(v)||v<0||v>2147483647)throw Error("invalid material");materials[i++]=v}
 return {origin:origin.slice(),size:size.slice(),materials};
}
