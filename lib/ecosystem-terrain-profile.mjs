import {ecologicalBiome} from "./ecosystem-biomes.mjs";
// Convert terrain climate/depth in world units to bounded reference-step
// forcing. The stock kernel stays independent of physical grid resolution.
export function terrainBiomeProfile({cell,depthUnit=10,minDepth=.05,maxDepth=35}){
 if(!cell||typeof cell.biome!=="string"||![cell.temperature,cell.rain,cell.depth,depthUnit,minDepth,maxDepth].every(Number.isFinite)||cell.rain<0||cell.depth<0||depthUnit<=0||minDepth<=0||maxDepth<minDepth)throw Error("invalid terrain climate profile");
 const p=ecologicalBiome(cell.biome);
 p.temperature=cell.temperature;
 if(p.kind==="aquatic"){
  // Streams have positive model depth even on a sloped channel with no
  // depression-fill depth. Permanent water levels are caller forcing.
  p.depth=Math.min(maxDepth,Math.max(minDepth,cell.depth?cell.depth/depthUnit:p.depth));
 }else p.rain=cell.rain;
 return p;
}
