import {writeFileSync} from "node:fs";
import {voxelSurface} from "../lib/voxel-surface.mjs";
const sample=(x,y,z)=>x>=0&&x<2&&y===0&&z===0?x+1:0;
const result=voxelSurface({size:[2,1,1],sample});
writeFileSync(process.argv[2]??"voxel-example.json",JSON.stringify(result.mesh));
