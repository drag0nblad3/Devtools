import {join} from "node:path";
import {SaveManifest} from "./save-manifest.mjs";
import {loadSave,storeSave} from "./save-file.mjs";
import {fingerprint} from "./state-fingerprint.mjs";
import {planRegionCommit,admitRegionManifest} from "./region-commit-plan.mjs";
// Single writer in trusted private directory. Immutable staged region files;
// root manifest is published last. Orphan staging files may remain after failure.
export function createRegionGenerationStore({directory,baseId,validateRegion,maxBytes=8*1024*1024}){
 if(typeof directory!=="string"||!directory||typeof baseId!=="string"||!baseId||baseId.length>256||typeof validateRegion!=="function")throw Error("invalid generation store");
 const label=v=>typeof v==="string"&&/^[a-zA-Z0-9_-]{1,160}$/.test(v);
 const manifestValid=s=>{
  if(!s||s.baseId!==baseId||!Number.isSafeInteger(s.generation)||s.generation<0||!Array.isArray(s.regions)||s.regions.length>100000)return false;
  const ids=new Set();for(const r of s.regions){if(!r||!label(r.id)||!Number.isSafeInteger(r.generation)||r.generation<1||r.generation>s.generation||r.file!=="g"+r.generation+"_"+r.id||!label(r.file)||ids.has(r.id))return false;ids.add(r.id)}return true;
 };
 const rootManifest=new SaveManifest("region-generation",[{id:"root",version:1,validate:manifestValid}]),rootPath=join(directory,"world-root.json");
 const options={maxBytes};
 function current(){const r=loadSave(rootPath,rootManifest,options);if(r.status==="missing")return {status:"empty",manifest:{baseId,generation:0,regions:[]}};if(!["loaded","recovered"].includes(r.status))return {status:r.status};const manifest=r.components[0].state;if(manifest.generation!==r.sequence)throw Error("root sequence mismatch");return {status:r.status,manifest}}
 function regionManifest(ref){return new SaveManifest("region-generation-data",[{id:"region",version:1,validate:s=>s?.baseId===baseId&&s.id===ref.id&&s.generation===ref.generation&&validateRegion(s.state,ref.id)===true}])}
 function regionPath(ref){return join(directory,ref.file+".json")}
 function readRegion(id){if(!label(id))throw Error("invalid region ID");const root=current();if(!root.manifest)return {status:root.status};const ref=root.manifest.regions.find(r=>r.id===id);if(!ref)return {status:"missing"};const result=loadSave(regionPath(ref),regionManifest(ref),options);if(!["loaded","recovered"].includes(result.status)||result.sequence!==ref.generation)return {status:"unavailable",source:result.status};return {status:"loaded",generation:ref.generation,state:result.components[0].state.state}}
 function commit({expected,changes}){
  const root=current();if(!root.manifest)return {status:root.status};if(!Array.isArray(changes))throw Error("invalid changes");
  const plan=planRegionCommit({current:root.manifest,expected,changes});if(plan.status!=="planned")return plan;
  const by=new Map(changes.map(c=>[c.id,c])),receipts=[],staged=[];
  // Preflight every changed state and existing stage before writing any new file.
  for(const ref of plan.writes){const m=regionManifest(ref),path=regionPath(ref),state={baseId,id:ref.id,generation:ref.generation,state:by.get(ref.id).state},packet=m.capture([{id:"region",state}],{sequence:ref.generation}),old=loadSave(path,m,options);
   if(old.status!=="missing"&&(!["loaded","recovered"].includes(old.status)||old.sequence!==ref.generation||fingerprint(old.components[0].state)!==fingerprint(state)))return {status:"stage_conflict",file:ref.file};
   staged.push({ref,m,path,packet,existing:old.status!=="missing"});
  }
  for(const s of staged){if(!s.existing)storeSave(s.path,s.m,s.packet,options);receipts.push({...s.ref,status:"stored"})}
  const ready=admitRegionManifest({plan,receipts});if(ready.status!=="ready")return ready;
  const manifest={baseId,...ready.manifest},packet=rootManifest.capture([{id:"root",state:manifest}],{sequence:plan.generation});
  storeSave(rootPath,rootManifest,packet,options);
  return {status:"committed",generation:plan.generation,manifest};
 }
 return {current,readRegion,commit};
}
