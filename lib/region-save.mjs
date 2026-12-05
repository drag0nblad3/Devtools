import {join} from "node:path";
import {SaveManifest} from "./save-manifest.mjs";
import {loadSave,storeSave} from "./save-file.mjs";
// Independent per-region atomic files with existing backup/checksum layer.
// No global cross-region transaction; caller owns world generation manifest.
export function createRegionStore({directory,baseId,regionSize,dimensions=2,maxBytes=8*1024*1024}){
 if(typeof directory!=="string"||!directory||typeof baseId!=="string"||!baseId||baseId.length>256||!Number.isSafeInteger(regionSize)||regionSize<1||![2,3].includes(dimensions))throw Error("invalid region store");
 const coord=p=>Array.isArray(p)&&p.length===dimensions&&p.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=100000000);
 const manifest=region=>new SaveManifest("region-store",[{id:"region",version:1,validate:s=>{
  if(!s||s.baseId!==baseId||s.regionSize!==regionSize||!coord(s.region)||s.region.some((v,i)=>v!==region[i])||!Array.isArray(s.records)||s.records.length>1000000)return false;
  const seen=new Set();for(const row of s.records){if(!Array.isArray(row)||row.length!==dimensions+1||!coord(row.slice(0,dimensions))||!Number.isSafeInteger(row[dimensions])||row.slice(0,dimensions).some((v,i)=>Math.floor(v/regionSize)!==region[i]))return false;const k=row.slice(0,dimensions).join(":");if(seen.has(k))return false;seen.add(k)}return true
 }}]);
 function slot(region){if(!coord(region))throw Error("invalid region");return join(directory,"region_"+region.join("_")+".json")}
 return {load(region){return loadSave(slot(region),manifest(region),{maxBytes})},store(region,records,sequence){const m=manifest(region),p=m.capture([{id:"region",state:{baseId,regionSize,region:region.slice(),records}}],{sequence});return storeSave(slot(region),m,p,{maxBytes})}};
}
